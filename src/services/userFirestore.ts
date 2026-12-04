import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isOwnerIdentity,
  OperationType,
} from '../firebase';
import {
  AccountWallpaper,
  ChatWallpaperMode,
  Language,
  ProfileVisibility,
  SitePolicy,
  UserFontChoice,
  UserPhoto,
  UserPhotoCategory,
  UserPost,
  UserProfile,
  UserProfileTheme,
} from '../types';
import { deleteStorageAsset, normalizeHex } from './appearanceFirestore';
import { translateUploadError, uploadValidatedImageAsset } from './mediaUpload';

export const DEFAULT_SITE_POLICY: SitePolicy = {
  allowUserRegistrations: true,
  allowUserAvatarUpload: true,
  allowUserTextColor: true,
  allowUserFontChoice: true,
  allowUserProfileTheme: true,
  maxUploadSizeMb: 5,
  maxFilesPerUser: 20,
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function toTimestampMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function mapUserDoc(uid: string, d: Record<string, unknown>, email?: string): UserProfile {
  const fontChoiceRaw = String(d.fontChoice || 'default');
  const fontChoice: UserFontChoice =
    fontChoiceRaw === 'Inter' ||
    fontChoiceRaw === 'DM Sans' ||
    fontChoiceRaw === 'IBM Plex Sans Arabic' ||
    fontChoiceRaw === 'Noto Sans Arabic'
      ? fontChoiceRaw
      : 'default';

  const fontSize =
    d.fontSize === '14px' || d.fontSize === '18px' ? d.fontSize : '16px';

  const profileTheme: UserProfileTheme =
    d.profileTheme === 'frost' || d.profileTheme === 'obsidian' ? d.profileTheme : 'glass';

  return {
    uid,
    ownerUid: String(d.ownerUid || uid),
    email,
    displayName: String(d.displayName || 'Member'),
    username: String(d.username || `@${uid.slice(0, 8)}`),
    bio: String(d.bio || ''),
    avatarUrl: String(d.avatarUrl || ''),
    avatarStoragePath: String(d.avatarStoragePath || ''),
    role: 'user',
    banned: d.banned === true,
    textColor: typeof d.textColor === 'string' ? d.textColor : '#0B0B0D',
    secondaryTextColor:
      typeof d.secondaryTextColor === 'string' ? d.secondaryTextColor : '#5F5E64',
    useCustomTextColor: d.useCustomTextColor === true,
    fontChoice,
    fontSize,
    profileTheme,
    profileVisibility: d.profileVisibility === 'private' ? 'private' : 'public',
    defaultContentVisibility:
      d.defaultContentVisibility === 'private' ? 'private' : 'public',
    uploadCount: typeof d.uploadCount === 'number' ? Math.max(0, d.uploadCount) : 0,
  };
}

// ---------- SITE GOVERNANCE POLICY ----------

export function subscribeSitePolicy(onUpdate: (policy: SitePolicy) => void): () => void {
  const refDoc = doc(db, 'site_settings', 'policy');
  return onSnapshot(
    refDoc,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(DEFAULT_SITE_POLICY);
        return;
      }
      const d = snap.data() || {};
      onUpdate({
        allowUserRegistrations: d.allowUserRegistrations !== false,
        allowUserAvatarUpload: d.allowUserAvatarUpload !== false,
        allowUserTextColor: d.allowUserTextColor !== false,
        allowUserFontChoice: d.allowUserFontChoice !== false,
        allowUserProfileTheme: d.allowUserProfileTheme !== false,
        maxUploadSizeMb:
          typeof d.maxUploadSizeMb === 'number'
            ? Math.min(15, Math.max(1, Math.round(d.maxUploadSizeMb)))
            : DEFAULT_SITE_POLICY.maxUploadSizeMb,
        maxFilesPerUser:
          typeof d.maxFilesPerUser === 'number'
            ? Math.min(100, Math.max(1, Math.round(d.maxFilesPerUser)))
            : DEFAULT_SITE_POLICY.maxFilesPerUser,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'site_settings/policy');
    }
  );
}

export async function saveSitePolicyInFirestore(
  ownerUid: string,
  policy: SitePolicy
): Promise<void> {
  const docRef = doc(db, 'site_settings', 'policy');
  const payload = {
    allowUserRegistrations: Boolean(policy.allowUserRegistrations),
    allowUserAvatarUpload: Boolean(policy.allowUserAvatarUpload),
    allowUserTextColor: Boolean(policy.allowUserTextColor),
    allowUserFontChoice: Boolean(policy.allowUserFontChoice),
    allowUserProfileTheme: Boolean(policy.allowUserProfileTheme),
    maxUploadSizeMb: Math.min(15, Math.max(1, Math.round(policy.maxUploadSizeMb || 5))),
    maxFilesPerUser: Math.min(100, Math.max(1, Math.round(policy.maxFilesPerUser || 20))),
  };

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      await updateDoc(docRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...payload,
        ownerUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_settings/policy');
  }
}

// ---------- USER ACCOUNT BOOTSTRAP & PROFILE ----------

const pendingUserBootstraps = new Map<string, Promise<UserProfile>>();

export async function bootstrapOrFetchUserAccount(
  user: User,
  policy: SitePolicy
): Promise<UserProfile> {
  if (!user.uid || !user.emailVerified) {
    throw new Error('Verified Google email is required to sign in.');
  }
  if (isOwnerIdentity(user.uid, user.email, user.emailVerified)) {
    throw new Error('Owner identity uses dedicated owner state.');
  }

  const existingPromise = pendingUserBootstraps.get(user.uid);
  if (existingPromise) return existingPromise;

  const run = (async (): Promise<UserProfile> => {
    const userRef = doc(db, 'users', user.uid);
    const privateRef = doc(db, 'users', user.uid, 'private', 'info');

    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const profile = mapUserDoc(user.uid, snap.data() || {}, user.email || undefined);
        // Ensure private email record stays synced if not banned
        if (!profile.banned && user.email) {
          try {
            const privSnap = await getDoc(privateRef);
            if (!privSnap.exists()) {
              await setDoc(privateRef, {
                uid: user.uid,
                ownerUid: user.uid,
                email: user.email,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } catch {
            // ignore private info sync error if banned or offline
          }
        }
        return profile;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
    }

    if (!policy.allowUserRegistrations) {
      throw new Error('New Google account registrations are currently paused by the Owner.');
    }

    const rawHandle = (user.email ? user.email.split('@')[0] : user.displayName || 'member')
      .replace(/[^a-zA-Z0-9_.-]/g, '')
      .slice(0, 28);
    const displayName = clampStr(user.displayName || rawHandle || 'Member', 80) || 'Member';
    const username = `@${(rawHandle || user.uid.slice(0, 8)).toLowerCase()}`.slice(0, 60);
    const avatarUrl = clampStr(user.photoURL || '', 2000);

    const batch = writeBatch(db);
    batch.set(userRef, {
      uid: user.uid,
      ownerUid: user.uid,
      displayName,
      username,
      bio: '',
      avatarUrl,
      avatarStoragePath: '',
      role: 'user',
      banned: false,
      textColor: '#0B0B0D',
      secondaryTextColor: '#5F5E64',
      useCustomTextColor: false,
      fontChoice: 'default',
      fontSize: '16px',
      profileTheme: 'glass',
      profileVisibility: 'public',
      defaultContentVisibility: 'public',
      uploadCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(privateRef, {
      uid: user.uid,
      ownerUid: user.uid,
      email: user.email || `${user.uid}@google.user`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      return {
        uid: user.uid,
        ownerUid: user.uid,
        email: user.email || undefined,
        displayName,
        username,
        bio: '',
        avatarUrl,
        avatarStoragePath: '',
        role: 'user',
        banned: false,
        textColor: '#0B0B0D',
        secondaryTextColor: '#5F5E64',
        useCustomTextColor: false,
        fontChoice: 'default',
        fontSize: '16px',
        profileTheme: 'glass',
        profileVisibility: 'public',
        defaultContentVisibility: 'public',
        uploadCount: 0,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
    }
  })();

  pendingUserBootstraps.set(user.uid, run);
  try {
    return await run;
  } finally {
    pendingUserBootstraps.delete(user.uid);
  }
}

export function subscribeCurrentUserProfile(
  uid: string,
  email: string | undefined,
  onUpdate: (profile: UserProfile | null) => void
): () => void {
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(mapUserDoc(uid, snap.data() || {}, email));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }
  );
}

export function subscribePublicUserProfiles(
  onUpdate: (profiles: UserProfile[]) => void
): () => void {
  const q = query(
    collection(db, 'users'),
    where('profileVisibility', '==', 'public'),
    where('banned', '==', false)
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => mapUserDoc(d.id, d.data() || {})));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  );
}

export function subscribeAllUsersForAdmin(
  onUpdate: (profiles: UserProfile[]) => void
): () => void {
  return onSnapshot(
    collection(db, 'users'),
    async (snap) => {
      const list = await Promise.all(
        snap.docs.map(async (d) => {
          let email: string | undefined;
          try {
            const priv = await getDoc(doc(db, 'users', d.id, 'private', 'info'));
            if (priv.exists()) {
              email = String(priv.data().email || '');
            }
          } catch {
            // ignore missing private doc
          }
          return mapUserDoc(d.id, d.data() || {}, email);
        })
      );
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  );
}

export async function setUserBannedStatusInFirestore(
  targetUid: string,
  banned: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      banned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function updatePersonalUserSettingsInFirestore(
  uid: string,
  current: UserProfile,
  updates: Partial<{
    displayName: string;
    username: string;
    bio: string;
    avatarUrl: string;
    avatarStoragePath: string;
    textColor: string;
    secondaryTextColor: string;
    useCustomTextColor: boolean;
    fontChoice: UserFontChoice;
    fontSize: '14px' | '16px' | '18px';
    profileTheme: UserProfileTheme;
    profileVisibility: ProfileVisibility;
    defaultContentVisibility: ProfileVisibility;
  }>,
  policy: SitePolicy
): Promise<void> {
  const nextUseCustomColor =
    updates.useCustomTextColor !== undefined
      ? policy.allowUserTextColor
        ? Boolean(updates.useCustomTextColor)
        : false
      : current.useCustomTextColor && policy.allowUserTextColor;

  const nextFontChoice: UserFontChoice =
    updates.fontChoice !== undefined
      ? policy.allowUserFontChoice
        ? updates.fontChoice
        : 'default'
      : current.fontChoice;

  const nextFontSize: '14px' | '16px' | '18px' =
    updates.fontSize !== undefined
      ? policy.allowUserFontChoice
        ? updates.fontSize
        : '16px'
      : current.fontSize;

  const nextTheme: UserProfileTheme =
    updates.profileTheme !== undefined
      ? policy.allowUserProfileTheme
        ? updates.profileTheme
        : 'glass'
      : current.profileTheme;

  const rawUsername = clampStr(updates.username ?? current.username, 60) || current.username;
  const formattedUsername = rawUsername.startsWith('@') ? rawUsername : `@${rawUsername}`;

  const payload = {
    displayName: clampStr(updates.displayName ?? current.displayName, 80) || current.displayName,
    username: formattedUsername.slice(0, 60),
    bio: clampStr(updates.bio ?? current.bio, 300),
    avatarUrl:
      updates.avatarUrl !== undefined
        ? updates.avatarUrl === '' || policy.allowUserAvatarUpload
          ? updates.avatarUrl.slice(0, 155000)
          : current.avatarUrl
        : current.avatarUrl,
    avatarStoragePath:
      updates.avatarStoragePath !== undefined
        ? updates.avatarStoragePath.slice(0, 300)
        : current.avatarStoragePath,
    textColor: normalizeHex(updates.textColor ?? current.textColor, '#0B0B0D'),
    secondaryTextColor: normalizeHex(
      updates.secondaryTextColor ?? current.secondaryTextColor,
      '#5F5E64'
    ),
    useCustomTextColor: nextUseCustomColor,
    fontChoice: nextFontChoice,
    fontSize: nextFontSize,
    profileTheme: nextTheme,
    profileVisibility: updates.profileVisibility ?? current.profileVisibility,
    defaultContentVisibility: updates.defaultContentVisibility ?? current.defaultContentVisibility,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function uploadUserAvatarToStorage(
  blobOrFile: Blob | File,
  uid: string,
  maxUploadSizeMb: number,
  fileExt = 'jpg',
  language: Language = 'en'
): Promise<{
  url: string;
  storagePath: string;
  mediaId: string;
  storedIn: 'firebase-storage' | 'firestore-inline';
}> {
  const maxBytes = Math.min(15, Math.max(1, maxUploadSizeMb)) * 1024 * 1024;
  const safeExt = fileExt.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'jpg';
  const storagePath = `user_uploads/${uid}/avatars/${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 7)}.${safeExt}`;

  const uploaded = await uploadValidatedImageAsset({
    fileOrBlob: blobOrFile,
    storagePath,
    maxBytes,
    language,
    maxDimension: 512,
    quality: 0.84,
    maxInlineChars: 120_000,
    cacheControl: 'public, max-age=31536000',
  });

  const mediaId = makeId('media');
  try {
    await setDoc(doc(db, 'user_media', mediaId), {
      ownerUid: uid,
      scope: 'avatar',
      conversationId: '',
      messageId: '',
      photoDocId: '',
      title: 'Profile Picture',
      imageUrl: uploaded.url,
      storagePath: uploaded.storagePath,
      mimeType: uploaded.mimeType,
      fileSizeBytes: uploaded.fileSizeBytes,
      visibility: 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (uploaded.storagePath) {
      await deleteStorageAsset(uploaded.storagePath).catch(() => {});
    }
    throw new Error(translateUploadError(err, language));
  }

  return {
    url: uploaded.url,
    storagePath: uploaded.storagePath,
    mediaId,
    storedIn: uploaded.storedIn,
  };
}

// ---------- ISOLATED PER-ACCOUNT PERSONAL WALLPAPER ----------

export function subscribeMyAccountWallpaper(
  uid: string,
  isOwner: boolean,
  onUpdate: (wallpaper: AccountWallpaper | null) => void
): () => void {
  const docRef = isOwner
    ? doc(db, 'site_settings', 'owner_personal')
    : doc(db, 'users', uid, 'private', 'wallpaper');
  const path = isOwner ? 'site_settings/owner_personal' : `users/${uid}/private/wallpaper`;

  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      const d = snap.data() || {};
      const modeRaw = String(d.mode || 'default');
      const mode: ChatWallpaperMode =
        modeRaw === 'color' || modeRaw === 'gradient' || modeRaw === 'image' ? modeRaw : 'default';
      onUpdate({
        ownerUid: String(d.ownerUid || uid),
        mode,
        color: String(d.color || ''),
        gradient: String(d.gradient || ''),
        imageUrl: String(d.imageUrl || ''),
        storagePath: String(d.storagePath || ''),
        mediaId: String(d.mediaId || ''),
        updatedAtMs: toTimestampMs(d.updatedAt),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveMyAccountWallpaper(
  uid: string,
  isOwner: boolean,
  current: AccountWallpaper | null,
  input: {
    mode: ChatWallpaperMode;
    color?: string;
    gradient?: string;
    imageFile?: File | null;
    maxUploadSizeMb: number;
    language?: Language;
  }
): Promise<{
  mode: ChatWallpaperMode;
  storedIn: 'firebase-storage' | 'firestore-inline' | 'none';
}> {
  const lang: Language = input.language === 'ar' ? 'ar' : 'en';
  let imageUrl = input.mode === 'image' ? current?.imageUrl || '' : '';
  let storagePath = input.mode === 'image' ? current?.storagePath || '' : '';
  let mediaId = input.mode === 'image' ? current?.mediaId || '' : '';
  let storedIn: 'firebase-storage' | 'firestore-inline' | 'none' = 'none';
  let newMediaPayload: Record<string, unknown> | null = null;

  if (input.mode === 'image' && input.imageFile) {
    const maxBytes = (isOwner ? 15 : input.maxUploadSizeMb) * 1024 * 1024;
    const targetPath = `private_media/${uid}/account_wallpaper/${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 7)}.jpg`;

    const uploaded = await uploadValidatedImageAsset({
      fileOrBlob: input.imageFile,
      storagePath: targetPath,
      maxBytes,
      language: lang,
      maxDimension: 1600,
      quality: 0.82,
      maxInlineChars: 450_000,
      cacheControl: 'private, max-age=86400',
    });

    imageUrl = uploaded.url;
    storagePath = uploaded.storagePath;
    mediaId = makeId('media');
    storedIn = uploaded.storedIn;
    newMediaPayload = {
      ownerUid: uid,
      scope: 'account_wallpaper',
      conversationId: '',
      messageId: '',
      photoDocId: '',
      title: lang === 'ar' ? 'خلفية الحساب' : 'Account Wallpaper',
      imageUrl,
      storagePath,
      mimeType: uploaded.mimeType,
      fileSizeBytes: uploaded.fileSizeBytes,
      visibility: 'private',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
  } else if (input.mode === 'image' && !imageUrl) {
    throw new Error(
      lang === 'ar'
        ? 'يرجى اختيار صورة خلفية صالحة أولاً.'
        : 'Please select a valid wallpaper image first.'
    );
  }

  const targetRef = isOwner
    ? doc(db, 'site_settings', 'owner_personal')
    : doc(db, 'users', uid, 'private', 'wallpaper');

  const batch = writeBatch(db);
  if (newMediaPayload && mediaId) {
    batch.set(doc(db, 'user_media', mediaId), newMediaPayload);
  }

  batch.set(targetRef, {
    ownerUid: uid,
    mode: input.mode,
    color: input.mode === 'color' ? normalizeHex(input.color || '#ECECEF', '#ECECEF') : '',
    gradient: input.mode === 'gradient' ? clampStr(input.gradient, 240) : '',
    imageUrl: input.mode === 'image' ? imageUrl : '',
    storagePath: input.mode === 'image' ? storagePath : '',
    mediaId: input.mode === 'image' ? mediaId : '',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { mode: input.mode, storedIn };
  } catch (err) {
    if (newMediaPayload && storagePath) {
      await deleteStorageAsset(storagePath).catch(() => {});
    }
    throw new Error(translateUploadError(err, lang));
  }
}

// ---------- USER PHOTOS & POSTS ----------

export function subscribeUserPhotos(
  currentUid: string | null,
  isOwner: boolean,
  onUpdate: (photos: UserPhoto[]) => void
): () => void {
  const mapSnap = (docs: { id: string; data: () => Record<string, unknown> }[]): UserPhoto[] =>
    docs.map((d) => {
      const data = d.data();
      const cat = String(data.category || 'personal');
      const category: UserPhotoCategory =
        cat === 'kyoto' || cat === 'architecture' || cat === 'stillness' ? cat : 'personal';
      return {
        id: d.id,
        ownerUid: String(data.ownerUid || ''),
        authorName: String(data.authorName || 'Member'),
        authorUsername: String(data.authorUsername || '@member'),
        title: String(data.title || 'Untitled'),
        description: String(data.description || ''),
        category,
        imageUrl: String(data.imageUrl || ''),
        storagePath: String(data.storagePath || ''),
        fileSizeBytes: Number(data.fileSizeBytes || 0),
        visibility: data.visibility === 'private' ? 'private' : 'public',
        createdAtMs: toTimestampMs(data.createdAt),
      };
    });

  if (isOwner) {
    return onSnapshot(
      collection(db, 'user_photos'),
      (snap) => {
        const list = mapSnap(snap.docs).sort((a, b) => b.createdAtMs - a.createdAtMs);
        onUpdate(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'user_photos')
    );
  }

  let publicList: UserPhoto[] = [];
  let ownList: UserPhoto[] = [];
  const emit = () => {
    const merged = new Map<string, UserPhoto>();
    for (const p of publicList) merged.set(p.id, p);
    for (const p of ownList) merged.set(p.id, p);
    onUpdate(Array.from(merged.values()).sort((a, b) => b.createdAtMs - a.createdAtMs));
  };

  const unsubPub = onSnapshot(
    query(collection(db, 'user_photos'), where('visibility', '==', 'public')),
    (snap) => {
      publicList = mapSnap(snap.docs);
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'user_photos')
  );

  let unsubOwn: (() => void) | null = null;
  if (currentUid) {
    unsubOwn = onSnapshot(
      query(collection(db, 'user_photos'), where('ownerUid', '==', currentUid)),
      (snap) => {
        ownList = mapSnap(snap.docs);
        emit();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'user_photos')
    );
  }

  return () => {
    unsubPub();
    unsubOwn?.();
  };
}

export async function uploadUserPhotoInFirestore(input: {
  uid: string;
  isOwner: boolean;
  authorName: string;
  authorUsername: string;
  title: string;
  description: string;
  category: UserPhotoCategory;
  file: File;
  visibility: ProfileVisibility;
  currentUploadCount: number;
  policy: SitePolicy;
  language?: Language;
}): Promise<string> {
  const lang: Language = input.language === 'ar' ? 'ar' : 'en';

  if (!input.isOwner && input.currentUploadCount >= input.policy.maxFilesPerUser) {
    throw new Error(
      lang === 'ar'
        ? `تم الوصول إلى الحد الأقصى للصور المرفوعة (${input.policy.maxFilesPerUser} ملفاً).`
        : `Upload quota reached (${input.policy.maxFilesPerUser} files maximum).`
    );
  }

  const effectiveMaxBytes = (input.isOwner ? 15 : input.policy.maxUploadSizeMb) * 1024 * 1024;
  const folderRoot = input.visibility === 'private' ? 'private_media' : 'user_uploads';
  const targetStoragePath = `${folderRoot}/${input.uid}/photos/${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 7)}.jpg`;

  const uploaded = await uploadValidatedImageAsset({
    fileOrBlob: input.file,
    storagePath: targetStoragePath,
    maxBytes: effectiveMaxBytes,
    language: lang,
    maxDimension: 1440,
    quality: 0.82,
    maxInlineChars: 420_000,
    cacheControl: input.visibility === 'private' ? 'private, max-age=3600' : 'public, max-age=31536000',
  });

  const photoId = makeId('uphoto');
  const mediaId = makeId('media');
  const cleanTitle = clampStr(input.title, 120) || 'Untitled Frame';
  const batch = writeBatch(db);
  batch.set(doc(db, 'user_photos', photoId), {
    ownerUid: input.uid,
    authorName: clampStr(input.authorName, 80) || 'Member',
    authorUsername: clampStr(input.authorUsername, 60) || '@member',
    title: cleanTitle,
    description: clampStr(input.description, 500),
    category: input.category,
    imageUrl: uploaded.url,
    storagePath: uploaded.storagePath,
    fileSizeBytes: uploaded.fileSizeBytes,
    visibility: input.visibility,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'user_media', mediaId), {
    ownerUid: input.uid,
    scope: 'profile_photo',
    conversationId: '',
    messageId: '',
    photoDocId: photoId,
    title: cleanTitle,
    imageUrl: uploaded.url,
    storagePath: uploaded.storagePath,
    mimeType: uploaded.mimeType,
    fileSizeBytes: uploaded.fileSizeBytes,
    visibility: input.visibility,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (!input.isOwner) {
    batch.update(doc(db, 'users', input.uid), {
      uploadCount: input.currentUploadCount + 1,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return photoId;
  } catch (err) {
    if (uploaded.storagePath) {
      await deleteStorageAsset(uploaded.storagePath).catch(() => {});
    }
    throw new Error(translateUploadError(err, lang));
  }
}

export async function updateUserPhotoInFirestore(
  photoId: string,
  updates: Partial<{
    title: string;
    description: string;
    category: UserPhotoCategory;
    visibility: ProfileVisibility;
  }>
): Promise<void> {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.title !== undefined) payload.title = clampStr(updates.title, 120) || 'Untitled';
  if (updates.description !== undefined) payload.description = clampStr(updates.description, 500);
  if (updates.category !== undefined) payload.category = updates.category;
  if (updates.visibility !== undefined) payload.visibility = updates.visibility;
  try {
    await updateDoc(doc(db, 'user_photos', photoId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `user_photos/${photoId}`);
  }
}

export async function deleteUserPhotoInFirestore(
  photo: UserPhoto,
  currentUploadCount: number,
  isOwnerActor: boolean
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'user_photos', photo.id));
    if (!isOwnerActor) {
      batch.update(doc(db, 'users', photo.ownerUid), {
        uploadCount: Math.max(0, currentUploadCount - 1),
        updatedAt: serverTimestamp(),
      });
    }

    // Also remove any linked user_media records pointing to this photo
    try {
      const mediaSnap = await getDocs(
        query(collection(db, 'user_media'), where('ownerUid', '==', photo.ownerUid))
      );
      mediaSnap.docs
        .filter((m) => m.data()?.photoDocId === photo.id)
        .forEach((m) => batch.delete(m.ref));
    } catch {
      // fallback if no linked user_media
    }

    await batch.commit();
    if (photo.storagePath) {
      await deleteStorageAsset(photo.storagePath).catch(() => {});
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `user_photos/${photo.id}`);
  }
}

export function subscribeUserPosts(
  currentUid: string | null,
  isOwner: boolean,
  onUpdate: (posts: UserPost[]) => void
): () => void {
  const mapSnap = (docs: { id: string; data: () => Record<string, unknown> }[]): UserPost[] =>
    docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerUid: String(data.ownerUid || ''),
        authorName: String(data.authorName || 'Member'),
        authorUsername: String(data.authorUsername || '@member'),
        title: String(data.title || 'Untitled'),
        body: String(data.body || ''),
        dir: data.dir === 'rtl' ? 'rtl' : 'ltr',
        visibility: data.visibility === 'private' ? 'private' : 'public',
        createdAtMs: toTimestampMs(data.createdAt),
      };
    });

  if (isOwner) {
    return onSnapshot(
      collection(db, 'user_posts'),
      (snap) => {
        onUpdate(mapSnap(snap.docs).sort((a, b) => b.createdAtMs - a.createdAtMs));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'user_posts')
    );
  }

  let publicList: UserPost[] = [];
  let ownList: UserPost[] = [];
  const emit = () => {
    const merged = new Map<string, UserPost>();
    for (const p of publicList) merged.set(p.id, p);
    for (const p of ownList) merged.set(p.id, p);
    onUpdate(Array.from(merged.values()).sort((a, b) => b.createdAtMs - a.createdAtMs));
  };

  const unsubPub = onSnapshot(
    query(collection(db, 'user_posts'), where('visibility', '==', 'public')),
    (snap) => {
      publicList = mapSnap(snap.docs);
      emit();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'user_posts')
  );

  let unsubOwn: (() => void) | null = null;
  if (currentUid) {
    unsubOwn = onSnapshot(
      query(collection(db, 'user_posts'), where('ownerUid', '==', currentUid)),
      (snap) => {
        ownList = mapSnap(snap.docs);
        emit();
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'user_posts')
    );
  }

  return () => {
    unsubPub();
    unsubOwn?.();
  };
}

export async function createUserPostInFirestore(input: {
  uid: string;
  authorName: string;
  authorUsername: string;
  title: string;
  body: string;
  visibility: ProfileVisibility;
}): Promise<string> {
  const postId = makeId('upost');
  const title = clampStr(input.title, 160) || 'Untitled';
  const body = clampStr(input.body, 20000);
  if (!body) throw new Error('Post content cannot be empty.');
  const dir = /[\u0600-\u06FF]/.test(`${title} ${body}`) ? 'rtl' : 'ltr';

  try {
    await setDoc(doc(db, 'user_posts', postId), {
      ownerUid: input.uid,
      authorName: clampStr(input.authorName, 80) || 'Member',
      authorUsername: clampStr(input.authorUsername, 60) || '@member',
      title,
      body,
      dir,
      visibility: input.visibility,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return postId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `user_posts/${postId}`);
  }
}

export async function updateUserPostInFirestore(
  postId: string,
  updates: Partial<{
    title: string;
    body: string;
    visibility: ProfileVisibility;
  }>
): Promise<void> {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.title !== undefined) payload.title = clampStr(updates.title, 160) || 'Untitled';
  if (updates.body !== undefined) {
    payload.body = clampStr(updates.body, 20000);
    payload.dir = /[\u0600-\u06FF]/.test(`${updates.title || ''} ${updates.body}`) ? 'rtl' : 'ltr';
  }
  if (updates.visibility !== undefined) payload.visibility = updates.visibility;
  try {
    await updateDoc(doc(db, 'user_posts', postId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `user_posts/${postId}`);
  }
}

export async function deleteUserPostInFirestore(postId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'user_posts', postId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `user_posts/${postId}`);
  }
}
