import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CHAT_REACTION_EMOJIS,
  ChatMessage,
  ChatParticipantSummary,
  ChatReactionEmoji,
  ChatTypingState,
  ChatWallpaperMode,
  Conversation,
  ConversationMember,
  Language,
  MessageForwardRef,
  MessageReplyRef,
  UserBlock,
  UserChatState,
  UserMediaRecord,
  UserMediaScope,
} from '../types';
import { deleteStorageAsset, normalizeHex } from './appearanceFirestore';
import { translateUploadError, uploadValidatedImageAsset } from './mediaUpload';

export const WALLPAPER_GRADIENT_PRESETS: {
  id: string;
  labelEn: string;
  labelAr: string;
  css: string;
}[] = [
  {
    id: 'mist',
    labelEn: 'Silver Mist',
    labelAr: 'ضباب فضي',
    css: 'linear-gradient(155deg, rgba(235,237,242,0.88) 0%, rgba(206,212,224,0.72) 100%)',
  },
  {
    id: 'obsidian',
    labelEn: 'Obsidian Silk',
    labelAr: 'حرير أوبسيديان',
    css: 'linear-gradient(155deg, rgba(24,25,30,0.92) 0%, rgba(44,46,56,0.86) 100%)',
  },
  {
    id: 'dawn',
    labelEn: 'Pearl Dawn',
    labelAr: 'فجر لؤلؤي',
    css: 'linear-gradient(145deg, rgba(244,234,228,0.85) 0%, rgba(220,226,238,0.82) 100%)',
  },
  {
    id: 'twilight',
    labelEn: 'Slate Twilight',
    labelAr: 'شفق رمادي',
    css: 'linear-gradient(150deg, rgba(46,56,74,0.88) 0%, rgba(28,32,44,0.92) 100%)',
  },
  {
    id: 'sage',
    labelEn: 'Quiet Sage',
    labelAr: 'مريمية هادئة',
    css: 'linear-gradient(145deg, rgba(214,224,218,0.86) 0%, rgba(232,236,234,0.86) 100%)',
  },
];

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function toTimestampMs(val: unknown): number {
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export function buildDmKey(uidA: string, uidB: string): string {
  const sorted = [uidA.trim(), uidB.trim()].sort();
  return `${sorted[0]}__${sorted[1]}`;
}

export function buildDmConversationId(uidA: string, uidB: string): string {
  const sorted = [uidA.trim(), uidB.trim()].sort();
  return `dm_${sorted[0]}_${sorted[1]}`.slice(0, 128);
}

export function isConversationHiddenForUser(
  conv: Conversation,
  state?: UserChatState
): boolean {
  if (!state || !state.hidden) return false;
  // Un-hide automatically if another user sent a message after this user cleared/hid the thread
  if (
    conv.lastMessageAtMs > state.clearedBeforeMs &&
    conv.lastMessageSenderUid &&
    conv.lastMessageSenderUid !== state.ownerUid
  ) {
    return false;
  }
  return true;
}

export function isConversationUnreadForUser(
  conv: Conversation,
  myUid: string,
  state?: UserChatState
): boolean {
  if (!conv.lastMessageSenderUid || conv.lastMessageSenderUid === myUid) return false;
  if (conv.lastMessageType === 'none') return false;
  if (state && conv.lastMessageAtMs <= state.clearedBeforeMs) return false;
  const lastRead = state?.lastReadMs || 0;
  return conv.lastMessageAtMs > lastRead;
}

function mapConversationDoc(id: string, d: Record<string, unknown>): Conversation {
  return {
    id,
    type: d.type === 'group' ? 'group' : 'dm',
    dmKey: String(d.dmKey || ''),
    title: String(d.title || ''),
    description: String(d.description || ''),
    photoUrl: String(d.photoUrl || ''),
    photoStoragePath: String(d.photoStoragePath || ''),
    createdBy: String(d.createdBy || ''),
    adminUids: Array.isArray(d.adminUids) ? d.adminUids.map(String) : [],
    memberUids: Array.isArray(d.memberUids) ? d.memberUids.map(String) : [],
    lastMessageText: String(d.lastMessageText || ''),
    lastMessageType:
      d.lastMessageType === 'image' || d.lastMessageType === 'text'
        ? d.lastMessageType
        : 'none',
    lastMessageSenderUid: String(d.lastMessageSenderUid || ''),
    lastMessageAtMs: toTimestampMs(d.lastMessageAt),
    createdAtMs: toTimestampMs(d.createdAt),
    updatedAtMs: toTimestampMs(d.updatedAt),
  };
}

function mapChatStateDoc(convId: string, d: Record<string, unknown>): UserChatState {
  const modeRaw = String(d.wallpaperMode || 'default');
  const wallpaperMode: ChatWallpaperMode =
    modeRaw === 'color' || modeRaw === 'gradient' || modeRaw === 'image' ? modeRaw : 'default';

  return {
    convId,
    ownerUid: String(d.ownerUid || ''),
    hidden: d.hidden === true,
    clearedBeforeMs: typeof d.clearedBeforeMs === 'number' ? Math.max(0, d.clearedBeforeMs) : 0,
    hiddenMessageIds: Array.isArray(d.hiddenMessageIds)
      ? d.hiddenMessageIds.map(String).slice(-500)
      : [],
    lastReadMs: typeof d.lastReadMs === 'number' ? Math.max(0, d.lastReadMs) : 0,
    wallpaperMode,
    wallpaperColor: String(d.wallpaperColor || ''),
    wallpaperGradient: String(d.wallpaperGradient || ''),
    wallpaperImageUrl: String(d.wallpaperImageUrl || ''),
    wallpaperStoragePath: String(d.wallpaperStoragePath || ''),
    wallpaperMediaId: String(d.wallpaperMediaId || ''),
    updatedAtMs: toTimestampMs(d.updatedAt),
  };
}

function defaultChatState(myUid: string, convId: string, prev?: UserChatState) {
  return {
    convId,
    ownerUid: myUid,
    hidden: prev?.hidden ?? false,
    clearedBeforeMs: prev?.clearedBeforeMs ?? 0,
    hiddenMessageIds: prev?.hiddenMessageIds ?? [],
    lastReadMs: prev?.lastReadMs ?? 0,
    wallpaperMode: prev?.wallpaperMode ?? ('default' as ChatWallpaperMode),
    wallpaperColor: prev?.wallpaperColor ?? '',
    wallpaperGradient: prev?.wallpaperGradient ?? '',
    wallpaperImageUrl: prev?.wallpaperImageUrl ?? '',
    wallpaperStoragePath: prev?.wallpaperStoragePath ?? '',
    wallpaperMediaId: prev?.wallpaperMediaId ?? '',
  };
}

// ---------- REAL-TIME SUBSCRIPTIONS ----------

export function subscribeUserConversations(
  uid: string,
  onUpdate: (conversations: Conversation[]) => void
): () => void {
  const q = query(collection(db, 'conversations'), where('memberUids', 'array-contains', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapConversationDoc(d.id, d.data() || {}))
        .sort((a, b) => b.lastMessageAtMs - a.lastMessageAtMs);
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'conversations');
    }
  );
}

export function subscribeUserChatStates(
  uid: string,
  onUpdate: (states: Record<string, UserChatState>) => void
): () => void {
  return onSnapshot(
    collection(db, 'users', uid, 'chat_states'),
    (snap) => {
      const map: Record<string, UserChatState> = {};
      snap.docs.forEach((d) => {
        map[d.id] = mapChatStateDoc(d.id, d.data() || {});
      });
      onUpdate(map);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/chat_states`);
    }
  );
}

export function subscribeConversationMembers(
  convId: string,
  onUpdate: (members: ConversationMember[]) => void
): () => void {
  return onSnapshot(
    collection(db, 'conversations', convId, 'members'),
    (snap) => {
      const list: ConversationMember[] = snap.docs.map((d) => {
        const data = d.data() || {};
        return {
          uid: String(data.uid || d.id),
          conversationId: String(data.conversationId || convId),
          displayName: String(data.displayName || 'Member'),
          username: String(data.username || '@member'),
          avatarUrl: String(data.avatarUrl || ''),
          role: data.role === 'admin' ? 'admin' : 'member',
          addedByUid: String(data.addedByUid || ''),
          lastReadAtMs: typeof data.lastReadAtMs === 'number' ? Math.max(0, data.lastReadAtMs) : 0,
          createdAtMs: toTimestampMs(data.createdAt),
          updatedAtMs: toTimestampMs(data.updatedAt),
        };
      });
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `conversations/${convId}/members`);
    }
  );
}

export function subscribeConversationMessages(
  convId: string,
  onUpdate: (messages: ChatMessage[]) => void
): () => void {
  const q = query(
    collection(db, 'conversations', convId, 'messages'),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: ChatMessage[] = snap.docs.map((d) => {
        const data = d.data() || {};
        const rawReactions =
          data.reactions && typeof data.reactions === 'object'
            ? Object.fromEntries(
                Object.entries(data.reactions as Record<string, unknown>).map(([k, v]) => [
                  k,
                  String(v),
                ])
              )
            : {};

        const rawReply = data.replyTo as Record<string, unknown> | undefined;
        const replyTo: MessageReplyRef | undefined =
          rawReply && typeof rawReply === 'object' && String(rawReply.messageId || '').trim()
            ? {
                messageId: String(rawReply.messageId),
                senderName: String(rawReply.senderName || 'Member'),
                textPreview: String(rawReply.textPreview || ''),
                type:
                  rawReply.type === 'image'
                    ? 'image'
                    : rawReply.type === 'text'
                    ? 'text'
                    : 'none',
              }
            : undefined;

        const rawFwd = data.forwardedFrom as Record<string, unknown> | undefined;
        const forwardedFrom: MessageForwardRef | undefined =
          rawFwd && typeof rawFwd === 'object' && rawFwd.isForwarded === true
            ? {
                isForwarded: true,
                senderName: String(rawFwd.senderName || 'Member'),
                isGroup: rawFwd.isGroup === true,
              }
            : undefined;

        return {
          id: d.id,
          conversationId: String(data.conversationId || convId),
          senderUid: String(data.senderUid || ''),
          senderName: String(data.senderName || 'Member'),
          senderAvatarUrl: String(data.senderAvatarUrl || ''),
          type: data.type === 'image' ? 'image' : 'text',
          text: String(data.text || ''),
          imageUrl: String(data.imageUrl || ''),
          imageStoragePath: String(data.imageStoragePath || ''),
          mediaId: String(data.mediaId || ''),
          isDeleted: data.isDeleted === true,
          deletedByUid: String(data.deletedByUid || ''),
          reactions: rawReactions,
          replyTo,
          forwardedFrom,
          createdAtMs: toTimestampMs(data.createdAt),
          updatedAtMs: toTimestampMs(data.updatedAt),
          deliveryState: 'sent',
        };
      });
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `conversations/${convId}/messages`);
    }
  );
}

export function subscribeConversationTyping(
  convId: string,
  onUpdate: (typing: ChatTypingState[]) => void
): () => void {
  return onSnapshot(
    collection(db, 'conversations', convId, 'typing'),
    (snap) => {
      const list: ChatTypingState[] = snap.docs.map((d) => {
        const data = d.data() || {};
        return {
          uid: String(data.uid || d.id),
          displayName: String(data.displayName || 'Member'),
          isTyping: data.isTyping === true,
          updatedAtMs: toTimestampMs(data.updatedAt),
        };
      });
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `conversations/${convId}/typing`);
    }
  );
}

export function subscribeMyUserMedia(
  uid: string,
  isOwner: boolean,
  onUpdate: (items: UserMediaRecord[]) => void
): () => void {
  const q = isOwner
    ? collection(db, 'user_media')
    : query(collection(db, 'user_media'), where('ownerUid', '==', uid));

  return onSnapshot(
    q,
    (snap) => {
      const list: UserMediaRecord[] = snap.docs
        .map((d) => {
          const data = d.data() || {};
          const scopeRaw = String(data.scope || 'profile_photo');
          const scope: UserMediaScope =
            scopeRaw === 'chat_image' ||
            scopeRaw === 'group_avatar' ||
            scopeRaw === 'chat_wallpaper' ||
            scopeRaw === 'account_wallpaper' ||
            scopeRaw === 'avatar'
              ? scopeRaw
              : 'profile_photo';
          const mimeRaw = String(data.mimeType || 'image/jpeg');
          const mimeType: 'image/jpeg' | 'image/png' | 'image/webp' =
            mimeRaw === 'image/png' || mimeRaw === 'image/webp' ? mimeRaw : 'image/jpeg';
          const visRaw = String(data.visibility || 'private');
          const visibility: 'public' | 'members' | 'private' =
            visRaw === 'public' || visRaw === 'members' ? visRaw : 'private';

          return {
            id: d.id,
            ownerUid: String(data.ownerUid || ''),
            scope,
            conversationId: String(data.conversationId || ''),
            messageId: String(data.messageId || ''),
            photoDocId: String(data.photoDocId || ''),
            title: String(data.title || 'Image'),
            imageUrl: String(data.imageUrl || ''),
            storagePath: String(data.storagePath || ''),
            mimeType,
            fileSizeBytes: Number(data.fileSizeBytes || 0),
            visibility,
            createdAtMs: toTimestampMs(data.createdAt),
            updatedAtMs: toTimestampMs(data.updatedAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'user_media');
    }
  );
}

// ---------- CONVERSATIONS & GROUPS ----------

export async function getOrCreateDmConversation(
  me: ChatParticipantSummary,
  other: ChatParticipantSummary,
  existingState?: UserChatState,
  options?: { isBlocked?: boolean; language?: Language }
): Promise<string> {
  if (!me.uid || !other.uid || me.uid === other.uid) {
    throw new Error('Cannot start a direct message with yourself.');
  }

  const dmKey = buildDmKey(me.uid, other.uid);
  const convId = buildDmConversationId(me.uid, other.uid);

  // Query by memberUids only (single array-contains index) and match dmKey client-side
  // so no manual composite Firestore index is required.
  const existingQuery = query(
    collection(db, 'conversations'),
    where('memberUids', 'array-contains', me.uid)
  );
  const existingSnap = await getDocs(existingQuery);
  const matchingDoc = existingSnap.docs.find((d) => d.data()?.dmKey === dmKey);
  if (matchingDoc) {
    const foundId = matchingDoc.id;
    if (existingState?.hidden) {
      await setDoc(doc(db, 'users', me.uid, 'chat_states', foundId), {
        ...defaultChatState(me.uid, foundId, existingState),
        hidden: false,
        updatedAt: serverTimestamp(),
      });
    }
    return foundId;
  }

  if (options?.isBlocked) {
    throw new Error(
      options.language === 'ar'
        ? 'لا يمكن بدء محادثة خاصة بسبب وجود حظر بين الحسابين.'
        : 'Direct chat cannot be created because one user has blocked the other.'
    );
  }

  const batch = writeBatch(db);
  const convRef = doc(db, 'conversations', convId);
  batch.set(convRef, {
    type: 'dm',
    dmKey,
    title: '',
    description: '',
    photoUrl: '',
    photoStoragePath: '',
    createdBy: me.uid,
    adminUids: [],
    memberUids: [me.uid, other.uid].sort(),
    lastMessageText: '',
    lastMessageType: 'none',
    lastMessageSenderUid: '',
    lastMessageAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'conversations', convId, 'members', me.uid), {
    uid: me.uid,
    conversationId: convId,
    displayName: clampStr(me.displayName, 80) || 'Member',
    username: clampStr(me.username, 60) || '@member',
    avatarUrl: clampStr(me.avatarUrl, 155000),
    role: 'member',
    addedByUid: me.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'conversations', convId, 'members', other.uid), {
    uid: other.uid,
    conversationId: convId,
    displayName: clampStr(other.displayName, 80) || 'Member',
    username: clampStr(other.username, 60) || '@member',
    avatarUrl: clampStr(other.avatarUrl, 155000),
    role: 'member',
    addedByUid: me.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return convId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `conversations/${convId}`);
  }
}

export async function createGroupConversation(
  me: ChatParticipantSummary,
  input: {
    title: string;
    description: string;
    photoFile?: File | null;
    members: ChatParticipantSummary[];
    isOwner: boolean;
    maxUploadSizeMb: number;
    language?: Language;
  }
): Promise<string> {
  const lang: Language = input.language === 'ar' ? 'ar' : 'en';
  const cleanTitle = clampStr(input.title, 100);
  if (!cleanTitle) {
    throw new Error(lang === 'ar' ? 'اسم المجموعة مطلوب.' : 'Group name is required.');
  }

  const convId = makeId('grp');
  let photoUrl = '';
  let photoStoragePath = '';
  let mediaId = '';
  let mimeType: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg';
  let fileSizeBytes = 0;

  if (input.photoFile) {
    const maxBytes = (input.isOwner ? 15 : input.maxUploadSizeMb) * 1024 * 1024;
    const targetStoragePath = `user_uploads/${me.uid}/groups/${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 7)}.jpg`;
    const uploaded = await uploadValidatedImageAsset({
      fileOrBlob: input.photoFile,
      storagePath: targetStoragePath,
      maxBytes,
      language: lang,
      maxDimension: 640,
      quality: 0.82,
      maxInlineChars: 320_000,
      cacheControl: 'public, max-age=31536000',
    });
    photoUrl = uploaded.url;
    photoStoragePath = uploaded.storagePath;
    mediaId = makeId('media');
    mimeType = uploaded.mimeType;
    fileSizeBytes = uploaded.fileSizeBytes;
  }

  const uniqueMap = new Map<string, ChatParticipantSummary>();
  uniqueMap.set(me.uid, me);
  input.members.forEach((m) => {
    if (m.uid && m.uid !== me.uid && uniqueMap.size < 50) {
      uniqueMap.set(m.uid, m);
    }
  });
  const memberUids = Array.from(uniqueMap.keys());

  const batch = writeBatch(db);
  batch.set(doc(db, 'conversations', convId), {
    type: 'group',
    dmKey: '',
    title: cleanTitle,
    description: clampStr(input.description, 400),
    photoUrl,
    photoStoragePath,
    createdBy: me.uid,
    adminUids: [me.uid],
    memberUids,
    lastMessageText: '',
    lastMessageType: 'none',
    lastMessageSenderUid: '',
    lastMessageAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  uniqueMap.forEach((member, uid) => {
    batch.set(doc(db, 'conversations', convId, 'members', uid), {
      uid,
      conversationId: convId,
      displayName: clampStr(member.displayName, 80) || 'Member',
      username: clampStr(member.username, 60) || '@member',
      avatarUrl: clampStr(member.avatarUrl, 155000),
      role: uid === me.uid ? 'admin' : 'member',
      addedByUid: me.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  if (mediaId && photoUrl) {
    batch.set(doc(db, 'user_media', mediaId), {
      ownerUid: me.uid,
      scope: 'group_avatar',
      conversationId: convId,
      messageId: '',
      photoDocId: '',
      title: `${cleanTitle} (Group)`,
      imageUrl: photoUrl,
      storagePath: photoStoragePath,
      mimeType,
      fileSizeBytes,
      visibility: 'members',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return convId;
  } catch (err) {
    if (photoStoragePath) {
      await deleteStorageAsset(photoStoragePath).catch(() => {});
    }
    throw new Error(translateUploadError(err, lang));
  }
}

export async function updateGroupDetails(
  conv: Conversation,
  meUid: string,
  input: {
    title: string;
    description: string;
    photoFile?: File | null;
    removePhoto?: boolean;
    isOwner: boolean;
    maxUploadSizeMb: number;
    language?: Language;
  }
): Promise<void> {
  const lang: Language = input.language === 'ar' ? 'ar' : 'en';
  if (conv.type !== 'group') throw new Error('Only group conversations can be edited.');
  if (!conv.adminUids.includes(meUid) && conv.createdBy !== meUid) {
    throw new Error('Group admin permission required.');
  }
  const cleanTitle = clampStr(input.title, 100);
  if (!cleanTitle) throw new Error(lang === 'ar' ? 'اسم المجموعة مطلوب.' : 'Group name is required.');

  let nextPhotoUrl = input.removePhoto ? '' : conv.photoUrl;
  let nextPhotoStoragePath = input.removePhoto ? '' : conv.photoStoragePath;
  let newMediaDoc: {
    mediaId: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    fileSizeBytes: number;
  } | null = null;

  if (input.photoFile) {
    const maxBytes = (input.isOwner ? 15 : input.maxUploadSizeMb) * 1024 * 1024;
    const targetStoragePath = `user_uploads/${meUid}/groups/${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 7)}.jpg`;
    const uploaded = await uploadValidatedImageAsset({
      fileOrBlob: input.photoFile,
      storagePath: targetStoragePath,
      maxBytes,
      language: lang,
      maxDimension: 640,
      quality: 0.82,
      maxInlineChars: 320_000,
      cacheControl: 'public, max-age=31536000',
    });

    nextPhotoUrl = uploaded.url;
    nextPhotoStoragePath = uploaded.storagePath;
    newMediaDoc = {
      mediaId: makeId('media'),
      mimeType: uploaded.mimeType,
      fileSizeBytes: uploaded.fileSizeBytes,
    };
  }

  const batch = writeBatch(db);
  batch.update(doc(db, 'conversations', conv.id), {
    title: cleanTitle,
    description: clampStr(input.description, 400),
    photoUrl: nextPhotoUrl,
    photoStoragePath: nextPhotoStoragePath,
    memberUids: conv.memberUids.includes(conv.createdBy)
      ? conv.memberUids
      : [conv.createdBy, ...conv.memberUids],
    adminUids: conv.adminUids.includes(conv.createdBy)
      ? conv.adminUids
      : [conv.createdBy, ...conv.adminUids],
    updatedAt: serverTimestamp(),
  });

  if (newMediaDoc) {
    batch.set(doc(db, 'user_media', newMediaDoc.mediaId), {
      ownerUid: meUid,
      scope: 'group_avatar',
      conversationId: conv.id,
      messageId: '',
      photoDocId: '',
      title: `${cleanTitle} (Group)`,
      imageUrl: nextPhotoUrl,
      storagePath: nextPhotoStoragePath,
      mimeType: newMediaDoc.mimeType,
      fileSizeBytes: newMediaDoc.fileSizeBytes,
      visibility: 'members',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    if (newMediaDoc && nextPhotoStoragePath) {
      await deleteStorageAsset(nextPhotoStoragePath).catch(() => {});
    }
    throw new Error(translateUploadError(err, lang));
  }
}

export async function addGroupMembers(
  conv: Conversation,
  actorUid: string,
  newMembers: ChatParticipantSummary[]
): Promise<void> {
  if (conv.type !== 'group') throw new Error('Not a group conversation.');
  if (!conv.adminUids.includes(actorUid) && conv.createdBy !== actorUid) {
    throw new Error('Only group admins can add members.');
  }

  const toAdd = newMembers.filter((m) => m.uid && !conv.memberUids.includes(m.uid));
  if (toAdd.length === 0) return;

  const updatedMemberUids = Array.from(new Set([...conv.memberUids, ...toAdd.map((m) => m.uid)])).slice(
    0,
    50
  );
  const updatedAdminUids = conv.adminUids.includes(conv.createdBy)
    ? conv.adminUids
    : [conv.createdBy, ...conv.adminUids];

  const batch = writeBatch(db);
  batch.update(doc(db, 'conversations', conv.id), {
    memberUids: updatedMemberUids,
    adminUids: updatedAdminUids,
    updatedAt: serverTimestamp(),
  });

  toAdd.forEach((m) => {
    if (updatedMemberUids.includes(m.uid)) {
      batch.set(doc(db, 'conversations', conv.id, 'members', m.uid), {
        uid: m.uid,
        conversationId: conv.id,
        displayName: clampStr(m.displayName, 80) || 'Member',
        username: clampStr(m.username, 60) || '@member',
        avatarUrl: clampStr(m.avatarUrl, 155000),
        role: 'member',
        addedByUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `conversations/${conv.id}`);
  }
}

export async function removeGroupMember(
  conv: Conversation,
  actorUid: string,
  targetUid: string
): Promise<void> {
  if (conv.type !== 'group') throw new Error('Not a group conversation.');
  if (targetUid === conv.createdBy) {
    throw new Error('Group creator cannot be removed.');
  }
  const isActorAdmin = conv.adminUids.includes(actorUid) || conv.createdBy === actorUid;
  if (!isActorAdmin && actorUid !== targetUid) {
    throw new Error('Only group admins can remove members.');
  }

  const nextMembers = conv.memberUids.filter((id) => id !== targetUid);
  const nextAdmins = conv.adminUids.filter((id) => id !== targetUid);

  const batch = writeBatch(db);
  batch.update(doc(db, 'conversations', conv.id), {
    memberUids: nextMembers,
    adminUids: nextAdmins,
    updatedAt: serverTimestamp(),
  });
  batch.delete(doc(db, 'conversations', conv.id, 'members', targetUid));

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `conversations/${conv.id}`);
  }
}

export async function setGroupMemberAdminRole(
  conv: Conversation,
  actorUid: string,
  targetUid: string,
  makeAdmin: boolean
): Promise<void> {
  if (conv.type !== 'group') throw new Error('Not a group conversation.');
  if (!conv.adminUids.includes(actorUid) && conv.createdBy !== actorUid) {
    throw new Error('Only group admins can update roles.');
  }
  if (targetUid === conv.createdBy && !makeAdmin) {
    throw new Error('Group creator always keeps admin role.');
  }

  const nextAdmins = makeAdmin
    ? Array.from(new Set([...conv.adminUids, conv.createdBy, targetUid])).slice(0, 20)
    : conv.adminUids.filter((id) => id !== targetUid || id === conv.createdBy);

  const batch = writeBatch(db);
  batch.update(doc(db, 'conversations', conv.id), {
    adminUids: nextAdmins,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'conversations', conv.id, 'members', targetUid), {
    role: makeAdmin ? 'admin' : 'member',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `conversations/${conv.id}`);
  }
}

// ---------- MESSAGING & IMAGE ATTACHMENTS ----------

export async function sendChatMessage(
  conv: Conversation,
  me: ChatParticipantSummary,
  input: {
    messageId?: string;
    text: string;
    imageFile?: File | Blob | null;
    replyTo?: MessageReplyRef;
    forwardedFrom?: MessageForwardRef;
    isOwner: boolean;
    maxUploadSizeMb: number;
    myChatState?: UserChatState;
    language?: Language;
  }
): Promise<string> {
  const lang: Language = input.language === 'ar' ? 'ar' : 'en';
  const cleanText = clampStr(input.text, 4000);
  if (!cleanText && !input.imageFile) {
    throw new Error(lang === 'ar' ? 'اكتب رسالة أو أرفق صورة.' : 'Write a message or attach an image.');
  }

  let type: 'text' | 'image' = 'text';
  let imageUrl = '';
  let imageStoragePath = '';
  let mediaId = '';
  let mimeType: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg';
  let fileSizeBytes = 0;

  if (input.imageFile) {
    const maxBytes = (input.isOwner ? 15 : input.maxUploadSizeMb) * 1024 * 1024;
    const targetStoragePath = `chat_media/${conv.id}/${me.uid}/${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 7)}.jpg`;
    const uploaded = await uploadValidatedImageAsset({
      fileOrBlob: input.imageFile,
      storagePath: targetStoragePath,
      maxBytes,
      language: lang,
      maxDimension: 1280,
      quality: 0.8,
      maxInlineChars: 420_000,
      cacheControl: 'private, max-age=86400',
    });
    type = 'image';
    imageUrl = uploaded.url;
    imageStoragePath = uploaded.storagePath;
    mediaId = makeId('media');
    mimeType = uploaded.mimeType;
    fileSizeBytes = uploaded.fileSizeBytes;
  }

  const requestedId = clampStr(input.messageId, 128);
  const messageId =
    requestedId && /^[a-zA-Z0-9_-]+$/.test(requestedId) ? requestedId : makeId('msg');
  const previewText =
    type === 'image' ? cleanText || (conv.type === 'group' ? 'Sent a photo' : 'Photo') : cleanText;

  const replyPayload: MessageReplyRef = input.replyTo?.messageId
    ? {
        messageId: clampStr(input.replyTo.messageId, 128),
        senderName: clampStr(input.replyTo.senderName, 80) || 'Member',
        textPreview: clampStr(input.replyTo.textPreview, 200),
        type:
          input.replyTo.type === 'image'
            ? 'image'
            : input.replyTo.type === 'text'
            ? 'text'
            : 'none',
      }
    : {
        messageId: '',
        senderName: '',
        textPreview: '',
        type: 'none',
      };

  const forwardPayload: MessageForwardRef = input.forwardedFrom?.isForwarded
    ? {
        isForwarded: true,
        senderName: clampStr(input.forwardedFrom.senderName, 80) || 'Member',
        isGroup: Boolean(input.forwardedFrom.isGroup),
      }
    : {
        isForwarded: false,
        senderName: '',
        isGroup: false,
      };

  const batch = writeBatch(db);

  if (type === 'image' && mediaId && imageUrl) {
    batch.set(doc(db, 'user_media', mediaId), {
      ownerUid: me.uid,
      scope: 'chat_image',
      conversationId: conv.id,
      messageId,
      photoDocId: '',
      title: clampStr(cleanText || 'Chat Photo', 140),
      imageUrl,
      storagePath: imageStoragePath,
      mimeType,
      fileSizeBytes,
      visibility: 'members',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(db, 'conversations', conv.id, 'messages', messageId), {
    conversationId: conv.id,
    senderUid: me.uid,
    senderName: clampStr(me.displayName, 80) || 'Member',
    senderAvatarUrl: clampStr(me.avatarUrl, 155000),
    type,
    text: cleanText,
    imageUrl,
    imageStoragePath,
    mediaId,
    isDeleted: false,
    deletedByUid: '',
    reactions: {},
    replyTo: replyPayload,
    forwardedFrom: forwardPayload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'conversations', conv.id), {
    lastMessageText: clampStr(previewText, 300),
    lastMessageType: type,
    lastMessageSenderUid: me.uid,
    lastMessageAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Ensure sender's local chat_state shows thread unhidden & marks own message read
  batch.set(doc(db, 'users', me.uid, 'chat_states', conv.id), {
    ...defaultChatState(me.uid, conv.id, input.myChatState),
    hidden: false,
    lastReadMs: Date.now() + 2000,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return messageId;
  } catch (err) {
    if (imageStoragePath) {
      await deleteStorageAsset(imageStoragePath).catch(() => {});
    }
    throw new Error(translateUploadError(err, lang));
  }
}

export async function toggleMessageReaction(
  convId: string,
  msg: ChatMessage,
  myUid: string,
  emoji: ChatReactionEmoji
): Promise<void> {
  if (msg.isDeleted) return;
  if (!CHAT_REACTION_EMOJIS.includes(emoji)) return;

  const currentReactions = msg.reactions ? { ...msg.reactions } : {};
  if (currentReactions[myUid] === emoji) {
    delete currentReactions[myUid];
  } else {
    currentReactions[myUid] = emoji;
  }

  try {
    await updateDoc(doc(db, 'conversations', convId, 'messages', msg.id), {
      reactions: currentReactions,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `conversations/${convId}/messages/${msg.id}`);
  }
}

export async function hideMessageForMeOnly(
  myUid: string,
  convId: string,
  messageId: string,
  currentState?: UserChatState
): Promise<void> {
  const prevIds = currentState?.hiddenMessageIds || [];
  if (prevIds.includes(messageId)) return;
  const nextIds = [...prevIds, messageId].slice(-500);
  try {
    await setDoc(doc(db, 'users', myUid, 'chat_states', convId), {
      ...defaultChatState(myUid, convId, currentState),
      hiddenMessageIds: nextIds,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${myUid}/chat_states/${convId}`);
  }
}

export async function deleteMessageForEveryone(
  conv: Conversation,
  msg: ChatMessage,
  actorUid: string
): Promise<void> {
  const isSender = msg.senderUid === actorUid;
  const isGroupAdmin =
    conv.type === 'group' && (conv.createdBy === actorUid || conv.adminUids.includes(actorUid));
  if (!isSender && !isGroupAdmin) {
    throw new Error('You do not have permission to delete this message for everyone.');
  }
  if (msg.isDeleted) return;

  try {
    await updateDoc(doc(db, 'conversations', conv.id, 'messages', msg.id), {
      text: '',
      imageUrl: '',
      imageStoragePath: '',
      mediaId: '',
      isDeleted: true,
      deletedByUid: actorUid,
      reactions: {},
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `conversations/${conv.id}/messages/${msg.id}`);
  }

  // Best-effort cleanup of the sender's attachment asset if actor owns it
  if (msg.imageStoragePath && isSender) {
    await deleteStorageAsset(msg.imageStoragePath).catch(() => {});
  }
  if (msg.mediaId && isSender) {
    await deleteDoc(doc(db, 'user_media', msg.mediaId)).catch(() => {});
  }
}

async function resolveForwardImageBlob(imageUrl: string): Promise<Blob> {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error('Unable to load image attachment for forwarding.');
  }
  return response.blob();
}

export async function forwardMessageToConversation(
  sourceMsg: ChatMessage,
  sourceIsGroup: boolean,
  targetConv: Conversation,
  me: ChatParticipantSummary,
  options: {
    isOwner: boolean;
    maxUploadSizeMb: number;
    targetChatState?: UserChatState;
    language?: Language;
  }
): Promise<string> {
  if (sourceMsg.isDeleted) {
    throw new Error(
      options.language === 'ar'
        ? 'لا يمكن مشاركة رسالة محذوفة.'
        : 'Deleted messages cannot be forwarded.'
    );
  }

  let clonedImageBlob: Blob | null = null;
  if (sourceMsg.type === 'image' && sourceMsg.imageUrl) {
    clonedImageBlob = await resolveForwardImageBlob(sourceMsg.imageUrl);
  }

  return sendChatMessage(targetConv, me, {
    text: sourceMsg.text,
    imageFile: clonedImageBlob,
    forwardedFrom: {
      isForwarded: true,
      senderName: sourceMsg.senderName || 'Member',
      isGroup: sourceIsGroup,
    },
    isOwner: options.isOwner,
    maxUploadSizeMb: options.maxUploadSizeMb,
    myChatState: options.targetChatState,
    language: options.language,
  });
}

export async function markConversationRead(
  myUid: string,
  convId: string,
  currentState?: UserChatState,
  lastMessageAtMs?: number,
  currentMemberLastReadMs?: number
): Promise<void> {
  const targetReadMs = Math.max(Date.now(), (lastMessageAtMs || 0) + 1);
  const needsStateUpdate =
    !currentState || currentState.lastReadMs < targetReadMs || currentState.hidden;
  const needsMemberReceiptUpdate =
    typeof currentMemberLastReadMs !== 'number' || currentMemberLastReadMs < targetReadMs - 500;

  if (!needsStateUpdate && !needsMemberReceiptUpdate) {
    return;
  }

  if (needsStateUpdate) {
    try {
      await setDoc(doc(db, 'users', myUid, 'chat_states', convId), {
        ...defaultChatState(myUid, convId, currentState),
        hidden: false,
        lastReadMs: targetReadMs,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // non-fatal read receipt update
    }
  }

  if (needsMemberReceiptUpdate) {
    try {
      await updateDoc(doc(db, 'conversations', convId, 'members', myUid), {
        lastReadAtMs: targetReadMs,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // non-fatal if member subdoc lacks receipt field or was removed
    }
  }
}

export async function deleteConversationForMeOnly(
  myUid: string,
  convId: string,
  currentState?: UserChatState
): Promise<void> {
  const now = Date.now() + 500;
  try {
    await setDoc(doc(db, 'users', myUid, 'chat_states', convId), {
      ...defaultChatState(myUid, convId, currentState),
      hidden: true,
      clearedBeforeMs: now,
      lastReadMs: Math.max(currentState?.lastReadMs || 0, now),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${myUid}/chat_states/${convId}`);
  }
}

// ---------- USER BLOCKING ----------

export function buildUserBlockId(blockerUid: string, blockedUid: string): string {
  return `${blockerUid.trim()}__${blockedUid.trim()}`;
}

export function subscribeMyUserBlocks(
  myUid: string,
  onUpdate: (blocks: { blockedByMe: UserBlock[]; blockedMeUids: string[] }) => void
): () => void {
  let blockedByMe: UserBlock[] = [];
  let blockedMeUids: string[] = [];

  const emit = () => {
    onUpdate({ blockedByMe, blockedMeUids });
  };

  const qOutgoing = query(collection(db, 'user_blocks'), where('blockerUid', '==', myUid));
  const qIncoming = query(collection(db, 'user_blocks'), where('blockedUid', '==', myUid));

  const unsubOut = onSnapshot(
    qOutgoing,
    (snap) => {
      blockedByMe = snap.docs
        .map((d) => {
          const data = d.data() || {};
          return {
            id: d.id,
            blockerUid: String(data.blockerUid || myUid),
            blockedUid: String(data.blockedUid || ''),
            blockedName: String(data.blockedName || 'Member'),
            blockedUsername: String(data.blockedUsername || ''),
            blockedAvatarUrl: String(data.blockedAvatarUrl || ''),
            createdAtMs: toTimestampMs(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      emit();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'user_blocks');
    }
  );

  const unsubIn = onSnapshot(
    qIncoming,
    (snap) => {
      blockedMeUids = snap.docs
        .map((d) => String(d.data()?.blockerUid || ''))
        .filter(Boolean);
      emit();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'user_blocks');
    }
  );

  return () => {
    unsubOut();
    unsubIn();
  };
}

export async function blockUserAccount(
  meUid: string,
  target: ChatParticipantSummary
): Promise<void> {
  if (!meUid || !target.uid || meUid === target.uid) {
    throw new Error('Cannot block your own account.');
  }
  const blockId = buildUserBlockId(meUid, target.uid);
  try {
    await setDoc(doc(db, 'user_blocks', blockId), {
      blockerUid: meUid,
      blockedUid: target.uid,
      blockedName: clampStr(target.displayName, 80) || 'Member',
      blockedUsername: clampStr(target.username, 60),
      blockedAvatarUrl: clampStr(target.avatarUrl, 155000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `user_blocks/${blockId}`);
  }
}

export async function unblockUserAccount(meUid: string, targetUid: string): Promise<void> {
  if (!meUid || !targetUid) return;
  const blockId = buildUserBlockId(meUid, targetUid);
  try {
    await deleteDoc(doc(db, 'user_blocks', blockId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `user_blocks/${blockId}`);
  }
}

export async function setConversationTyping(
  convId: string,
  myUid: string,
  displayName: string,
  isTyping: boolean
): Promise<void> {
  try {
    await setDoc(doc(db, 'conversations', convId, 'typing', myUid), {
      uid: myUid,
      displayName: clampStr(displayName, 80) || 'Member',
      isTyping,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore transient typing sync failure
  }
}

// ---------- ISOLATED PER-USER CHAT / GROUP WALLPAPERS ----------

export async function saveMyChatWallpaper(
  myUid: string,
  convId: string,
  currentState: UserChatState | undefined,
  input: {
    mode: ChatWallpaperMode;
    color?: string;
    gradient?: string;
    imageFile?: File | null;
    isOwner: boolean;
    maxUploadSizeMb: number;
    language?: Language;
  }
): Promise<void> {
  const lang: Language = input.language === 'ar' ? 'ar' : 'en';
  let wallpaperImageUrl = input.mode === 'image' ? currentState?.wallpaperImageUrl || '' : '';
  let wallpaperStoragePath =
    input.mode === 'image' ? currentState?.wallpaperStoragePath || '' : '';
  let wallpaperMediaId = input.mode === 'image' ? currentState?.wallpaperMediaId || '' : '';
  let newMediaPayload: Record<string, unknown> | null = null;

  if (input.mode === 'image' && input.imageFile) {
    const maxBytes = (input.isOwner ? 15 : input.maxUploadSizeMb) * 1024 * 1024;
    const targetStoragePath = `private_media/${myUid}/wallpapers/${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 7)}.jpg`;
    const uploaded = await uploadValidatedImageAsset({
      fileOrBlob: input.imageFile,
      storagePath: targetStoragePath,
      maxBytes,
      language: lang,
      maxDimension: 1280,
      quality: 0.8,
      maxInlineChars: 420_000,
      cacheControl: 'private, max-age=86400',
    });

    wallpaperImageUrl = uploaded.url;
    wallpaperStoragePath = uploaded.storagePath;
    wallpaperMediaId = makeId('media');
    newMediaPayload = {
      ownerUid: myUid,
      scope: 'chat_wallpaper',
      conversationId: convId,
      messageId: '',
      photoDocId: '',
      title: 'Chat Wallpaper',
      imageUrl: wallpaperImageUrl,
      storagePath: wallpaperStoragePath,
      mimeType: uploaded.mimeType,
      fileSizeBytes: uploaded.fileSizeBytes,
      visibility: 'private',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
  }

  const batch = writeBatch(db);
  if (newMediaPayload && wallpaperMediaId) {
    batch.set(doc(db, 'user_media', wallpaperMediaId), newMediaPayload);
  }

  batch.set(doc(db, 'users', myUid, 'chat_states', convId), {
    ...defaultChatState(myUid, convId, currentState),
    wallpaperMode: input.mode,
    wallpaperColor: input.mode === 'color' ? normalizeHex(input.color || '#E8EAEF', '#E8EAEF') : '',
    wallpaperGradient: input.mode === 'gradient' ? clampStr(input.gradient, 240) : '',
    wallpaperImageUrl,
    wallpaperStoragePath,
    wallpaperMediaId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    if (newMediaPayload && wallpaperStoragePath) {
      await deleteStorageAsset(wallpaperStoragePath).catch(() => {});
    }
    throw new Error(translateUploadError(err, lang));
  }
}

// ---------- COMPLETE UPLOADED IMAGE DELETE (STORAGE + FIRESTORE REFERENCES) ----------

export async function deleteUserMediaCompletely(
  media: UserMediaRecord,
  context: {
    actorUid: string;
    isOwner: boolean;
    currentUserUploadCount: number;
    currentAvatarStoragePath?: string;
    currentAvatarUrl?: string;
    ownerAvatarStoragePath?: string;
    ownerAvatarUrl?: string;
    onClearOwnerAvatar?: () => Promise<void>;
    onClearUserAvatar?: () => Promise<void>;
  }
): Promise<void> {
  if (!context.isOwner && media.ownerUid !== context.actorUid) {
    throw new Error('Permission denied: you can only delete images uploaded by your own account.');
  }

  // 1. Delete physical file in Firebase Storage
  if (media.storagePath) {
    await deleteStorageAsset(media.storagePath);
  }

  // 2. Delete central tracking document
  try {
    await deleteDoc(doc(db, 'user_media', media.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `user_media/${media.id}`);
  }

  // 3. Clean up any linked Firestore references safely
  if (media.scope === 'profile_photo' && media.photoDocId) {
    try {
      const photoSnap = await getDoc(doc(db, 'user_photos', media.photoDocId));
      if (photoSnap.exists()) {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'user_photos', media.photoDocId));
        if (!context.isOwner && media.ownerUid === context.actorUid) {
          batch.update(doc(db, 'users', media.ownerUid), {
            uploadCount: Math.max(0, context.currentUserUploadCount - 1),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }
    } catch {
      // already removed or owner cleanup
    }
  }

  if (media.scope === 'chat_image' && media.conversationId && media.messageId) {
    try {
      await updateDoc(doc(db, 'conversations', media.conversationId, 'messages', media.messageId), {
        imageUrl: '',
        imageStoragePath: '',
        mediaId: '',
        isDeleted: true,
        text: '',
        updatedAt: serverTimestamp(),
      });
    } catch {
      // sender may have left conversation later; Storage & media doc already deleted
    }
  }

  if (media.scope === 'group_avatar' && media.conversationId) {
    try {
      const convSnap = await getDoc(doc(db, 'conversations', media.conversationId));
      const cData = convSnap.exists() ? convSnap.data() : null;
      const matchesGroupPhoto =
        cData &&
        ((Boolean(media.storagePath) && cData.photoStoragePath === media.storagePath) ||
          (Boolean(media.imageUrl) && cData.photoUrl === media.imageUrl));
      if (matchesGroupPhoto) {
        await updateDoc(doc(db, 'conversations', media.conversationId), {
          photoUrl: '',
          photoStoragePath: '',
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // user may no longer be group admin
    }
  }

  if (media.scope === 'chat_wallpaper' && media.conversationId) {
    try {
      const stateRef = doc(db, 'users', media.ownerUid, 'chat_states', media.conversationId);
      const stateSnap = await getDoc(stateRef);
      const sData = stateSnap.exists() ? stateSnap.data() : null;
      const matchesWallpaper =
        sData &&
        (sData.wallpaperMediaId === media.id ||
          (Boolean(media.storagePath) && sData.wallpaperStoragePath === media.storagePath));
      if (matchesWallpaper) {
        const prev = mapChatStateDoc(media.conversationId, sData);
        await setDoc(stateRef, {
          ...defaultChatState(media.ownerUid, media.conversationId, prev),
          wallpaperMode: 'default',
          wallpaperColor: '',
          wallpaperGradient: '',
          wallpaperImageUrl: '',
          wallpaperStoragePath: '',
          wallpaperMediaId: '',
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // ignore if user state missing
    }
  }

  if (media.scope === 'account_wallpaper') {
    try {
      const isUploaderOwner = context.isOwner && media.ownerUid === context.actorUid;
      const wallRef = isUploaderOwner
        ? doc(db, 'site_settings', 'owner_personal')
        : doc(db, 'users', media.ownerUid, 'private', 'wallpaper');
      const wallSnap = await getDoc(wallRef);
      const wData = wallSnap.exists() ? wallSnap.data() : null;
      const matchesAccountWall =
        wData &&
        (wData.mediaId === media.id ||
          (Boolean(media.storagePath) && wData.storagePath === media.storagePath));
      if (matchesAccountWall) {
        await setDoc(wallRef, {
          ownerUid: media.ownerUid,
          mode: 'default',
          color: '',
          gradient: '',
          imageUrl: '',
          storagePath: '',
          mediaId: '',
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // ignore if permissions forbid owner deleting another user's private doc
    }
  }

  if (media.scope === 'avatar') {
    const matchesOwnerAvatar =
      context.isOwner &&
      media.ownerUid === context.actorUid &&
      ((Boolean(media.storagePath) && context.ownerAvatarStoragePath === media.storagePath) ||
        (!media.storagePath &&
          Boolean(media.imageUrl) &&
          context.ownerAvatarUrl === media.imageUrl));
    const matchesUserAvatar =
      !context.isOwner &&
      media.ownerUid === context.actorUid &&
      ((Boolean(media.storagePath) && context.currentAvatarStoragePath === media.storagePath) ||
        (!media.storagePath &&
          Boolean(media.imageUrl) &&
          context.currentAvatarUrl === media.imageUrl));

    if (matchesOwnerAvatar && context.onClearOwnerAvatar) {
      await context.onClearOwnerAvatar().catch(() => {});
    } else if (matchesUserAvatar && context.onClearUserAvatar) {
      await context.onClearUserAvatar().catch(() => {});
    }
  }
}
