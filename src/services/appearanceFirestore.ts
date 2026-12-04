import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from '../firebase';
import { AppearancePrefs, Language, ThemeMode, TransitionSpeed } from '../types';
import { translateUploadError, uploadValidatedImageAsset } from './mediaUpload';

const SITE_SETTINGS_COL = 'site_settings';
const APPEARANCE_DOC_ID = 'appearance';

export const ALLOWED_FONT_EXTENSIONS = ['ttf', 'otf', 'woff', 'woff2'] as const;
export const MAX_FONT_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const;
export const MAX_IMAGE_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

export type FontFormat = (typeof ALLOWED_FONT_EXTENSIONS)[number];

export interface ValidatedFontFile {
  ok: true;
  ext: FontFormat;
  displayName: string;
}

export interface InvalidFontFile {
  ok: false;
  reason: 'unsupported_type' | 'file_too_large';
}

export function validateFontFile(file: File): ValidatedFontFile | InvalidFontFile {
  const parts = file.name.split('.');
  const rawExt = parts.length > 1 ? parts.pop()!.toLowerCase() : '';
  if (!ALLOWED_FONT_EXTENSIONS.includes(rawExt as FontFormat)) {
    return { ok: false, reason: 'unsupported_type' };
  }
  if (file.size <= 0 || file.size > MAX_FONT_FILE_BYTES) {
    return { ok: false, reason: 'file_too_large' };
  }
  const cleanName = file.name
    .replace(/\.(ttf|otf|woff|woff2)$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim()
    .slice(0, 80);
  return {
    ok: true,
    ext: rawExt as FontFormat,
    displayName: cleanName || 'Custom Font',
  };
}

export function validateImageFile(
  file: File
): { ok: true; ext: string } | { ok: false; reason: 'unsupported_type' | 'file_too_large' } {
  const parts = file.name.split('.');
  const rawExt = parts.length > 1 ? parts.pop()!.toLowerCase() : '';
  const mimeOk = /^image\/(jpeg|jpg|png|webp)$/i.test(file.type || '');
  if (!ALLOWED_IMAGE_EXTENSIONS.includes(rawExt as (typeof ALLOWED_IMAGE_EXTENSIONS)[number]) && !mimeOk) {
    return { ok: false, reason: 'unsupported_type' };
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_FILE_BYTES) {
    return { ok: false, reason: 'file_too_large' };
  }
  return { ok: true, ext: rawExt || 'webp' };
}

export function normalizeHex(hex: string, fallback: string): string {
  const trimmed = (hex || '').trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  if (/^[0-9A-Fa-f]{6}$/.test(trimmed)) {
    return `#${trimmed.toUpperCase()}`;
  }
  return fallback;
}

export function subscribeSiteAppearance(
  onUpdate: (prefs: Partial<AppearancePrefs> & { themeMode?: ThemeMode }) => void
): () => void {
  const docRef = doc(db, SITE_SETTINGS_COL, APPEARANCE_DOC_ID);
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data() || {};
      const speed: TransitionSpeed =
        d.transitionSpeed === 'calm' || d.transitionSpeed === 'brisk' ? d.transitionSpeed : 'natural';
      const baseSize =
        d.baseFontSize === '14px' || d.baseFontSize === '18px' ? d.baseFontSize : '16px';
      const englishFont = d.englishFont === 'DM Sans' ? 'DM Sans' : 'Inter';
      const arabicFont =
        d.arabicFont === 'Noto Sans Arabic' ? 'Noto Sans Arabic' : 'IBM Plex Sans Arabic';

      onUpdate({
        appTitle: typeof d.appTitle === 'string' ? d.appTitle : undefined,
        displayName: typeof d.displayName === 'string' ? d.displayName : undefined,
        username: typeof d.username === 'string' ? d.username : undefined,
        location: typeof d.location === 'string' ? d.location : undefined,
        bio: typeof d.bio === 'string' ? d.bio : undefined,
        shortBio: typeof d.shortBio === 'string' ? d.shortBio : undefined,
        profileAvatarUrl:
          typeof d.profileAvatarUrl === 'string' ? d.profileAvatarUrl : '',
        profileAvatarStoragePath:
          typeof d.profileAvatarStoragePath === 'string' ? d.profileAvatarStoragePath : '',
        themeMode: d.themeMode === 'dark' ? 'dark' : d.themeMode === 'light' ? 'light' : undefined,
        bgColor: typeof d.bgColor === 'string' ? d.bgColor : undefined,
        cardColor: typeof d.cardColor === 'string' ? d.cardColor : undefined,
        textColor: typeof d.textColor === 'string' ? d.textColor : undefined,
        headingColor: typeof d.headingColor === 'string' ? d.headingColor : undefined,
        secondaryTextColor:
          typeof d.secondaryTextColor === 'string' ? d.secondaryTextColor : undefined,
        useCustomColors: typeof d.useCustomColors === 'boolean' ? d.useCustomColors : undefined,
        glassOpacity:
          typeof d.glassOpacity === 'number'
            ? Math.min(95, Math.max(25, d.glassOpacity))
            : undefined,
        backdropBlur:
          typeof d.backdropBlur === 'number'
            ? Math.min(32, Math.max(0, d.backdropBlur))
            : undefined,
        reflectionIntensity:
          typeof d.reflectionIntensity === 'number'
            ? Math.min(100, Math.max(0, d.reflectionIntensity))
            : undefined,
        transitionSpeed: speed,
        englishFont,
        arabicFont,
        baseFontSize: baseSize,
        customFontName: typeof d.customFontName === 'string' ? d.customFontName : '',
        customFontUrl: typeof d.customFontUrl === 'string' ? d.customFontUrl : '',
        customFontStoragePath:
          typeof d.customFontStoragePath === 'string' ? d.customFontStoragePath : '',
        customFontFormat: typeof d.customFontFormat === 'string' ? d.customFontFormat : '',
      });
    },
    (error) => handleFirestoreError(error, OperationType.GET, `${SITE_SETTINGS_COL}/${APPEARANCE_DOC_ID}`)
  );
}

export async function saveSiteAppearanceInFirestore(
  ownerUid: string,
  themeMode: ThemeMode,
  prefs: AppearancePrefs
): Promise<void> {
  const path = `${SITE_SETTINGS_COL}/${APPEARANCE_DOC_ID}`;
  const docRef = doc(db, SITE_SETTINGS_COL, APPEARANCE_DOC_ID);

  const payload = {
    appTitle: (prefs.appTitle || 'MEMORIES').trim().slice(0, 80) || 'MEMORIES',
    displayName: (prefs.displayName || 'Archive Owner').trim().slice(0, 120) || 'Archive Owner',
    username: (prefs.username || '@archive').trim().slice(0, 80) || '@archive',
    location: (prefs.location || '').trim().slice(0, 120),
    bio: (prefs.bio || '').trim().slice(0, 500),
    shortBio: (prefs.shortBio || '').trim().slice(0, 300),
    profileAvatarUrl: (prefs.profileAvatarUrl || '').slice(0, 500000),
    profileAvatarStoragePath: (prefs.profileAvatarStoragePath || '').slice(0, 300),
    themeMode,
    bgColor: normalizeHex(prefs.bgColor, '#ECECEF'),
    cardColor: normalizeHex(prefs.cardColor, '#FFFFFF'),
    textColor: normalizeHex(prefs.textColor, '#1B1B1E'),
    headingColor: normalizeHex(prefs.headingColor, '#0B0B0D'),
    secondaryTextColor: normalizeHex(prefs.secondaryTextColor, '#5F5E64'),
    useCustomColors: Boolean(prefs.useCustomColors),
    glassOpacity: Math.min(95, Math.max(25, Number(prefs.glassOpacity) || 68)),
    backdropBlur: Math.min(32, Math.max(0, Number(prefs.backdropBlur) || 18)),
    reflectionIntensity: Math.min(100, Math.max(0, Number(prefs.reflectionIntensity) ?? 62)),
    transitionSpeed: prefs.transitionSpeed,
    englishFont: prefs.englishFont,
    arabicFont: prefs.arabicFont,
    baseFontSize: prefs.baseFontSize,
    customFontName: (prefs.customFontName || '').slice(0, 120),
    customFontUrl: (prefs.customFontUrl || '').slice(0, 2000),
    customFontStoragePath: (prefs.customFontStoragePath || '').slice(0, 300),
    customFontFormat: (prefs.customFontFormat || '').slice(0, 20),
  };

  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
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
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function uploadCustomFontToStorage(
  file: File,
  ownerUid: string,
  language: Language = 'en'
): Promise<{
  url: string;
  storagePath: string;
  name: string;
  format: FontFormat;
}> {
  const check = validateFontFile(file);
  if (!check.ok) {
    throw new Error(
      check.reason === 'file_too_large'
        ? language === 'ar'
          ? 'حجم ملف الخط يتجاوز الحد الأقصى 5 ميجابايت.'
          : 'Font file exceeds 5 MB limit.'
        : language === 'ar'
          ? 'صيغة الخط غير مدعومة. استخدم TTF أو OTF أو WOFF أو WOFF2.'
          : 'Unsupported font format. Use TTF, OTF, WOFF, or WOFF2.'
    );
  }

  const safeSlug = check.displayName.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40) || 'font';
  const storagePath = `fonts/${ownerUid}/${Date.now()}_${safeSlug}.${check.ext}`;
  const fontRef = ref(storage, storagePath);

  const mimeMap: Record<FontFormat, string> = {
    ttf: 'font/ttf',
    otf: 'font/otf',
    woff: 'font/woff',
    woff2: 'font/woff2',
  };

  try {
    await uploadBytes(fontRef, file, {
      contentType: mimeMap[check.ext],
      cacheControl: 'public, max-age=31536000',
    });
    const url = await getDownloadURL(fontRef);
    return {
      url,
      storagePath,
      name: check.displayName,
      format: check.ext,
    };
  } catch (err) {
    throw new Error(translateUploadError(err, language));
  }
}

export async function uploadImageAssetToStorage(
  blobOrFile: Blob | File,
  folder: 'avatars' | 'novel-covers',
  ownerUid: string,
  fileExt = 'jpg',
  language: Language = 'en'
): Promise<{ url: string; storagePath: string; storedIn: 'firebase-storage' | 'firestore-inline' }> {
  const safeExt = fileExt.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'jpg';
  const storagePath = `${folder}/${ownerUid}/${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 7)}.${safeExt}`;

  const uploaded = await uploadValidatedImageAsset({
    fileOrBlob: blobOrFile,
    storagePath,
    maxBytes: MAX_IMAGE_FILE_BYTES,
    language,
    maxDimension: folder === 'avatars' ? 512 : 1200,
    quality: folder === 'avatars' ? 0.84 : 0.82,
    maxInlineChars: folder === 'avatars' ? 140_000 : 420_000,
  });
  return {
    url: uploaded.url,
    storagePath: uploaded.storagePath,
    storedIn: uploaded.storedIn,
  };
}

export async function deleteStorageAsset(storagePath: string): Promise<void> {
  if (!storagePath) return;
  try {
    const targetRef = ref(storage, storagePath);
    await deleteObject(targetRef);
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code !== 'storage/object-not-found') {
      throw err;
    }
  }
}

export const deleteCustomFontFromStorage = deleteStorageAsset;
