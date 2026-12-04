import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, storage } from '../firebase';
import { Language } from '../types';
import {
  AllowedImageMime,
  compressImageForUpload,
  encodeValidatedImageDataUrl,
  validateImageUploadStrict,
} from '../utils/fileValidation';

import {
  isStorageBucketUnavailableError,
  translateUploadError,
} from '../utils/uploadErrors';

export { isStorageBucketUnavailableError, translateUploadError };

export interface UploadedImageAsset {
  url: string;
  storagePath: string;
  mimeType: AllowedImageMime;
  fileSizeBytes: number;
  storedIn: 'firebase-storage' | 'firestore-inline';
}

/**
 * End-to-end authenticated, validated, compressed image upload pipeline:
 * 1. Verifies Firebase Auth session & verified email
 * 2. Validates file size, extension, declared MIME, magic bytes, and bitmap decode
 * 3. Compresses & resizes image appropriately for mobile performance
 * 4. Uploads to Firebase Storage under owner-scoped path + returns HTTPS download URL
 * 5. If Firebase Storage bucket is uninitialized (404 / bucket-not-found), encodes a strict
 *    raster image fallback cleanly so account-scoped saves still persist across refreshes.
 */
export async function uploadValidatedImageAsset(input: {
  fileOrBlob: File | Blob;
  storagePath: string;
  maxBytes: number;
  language?: Language;
  maxDimension?: number;
  quality?: number;
  maxInlineChars?: number;
  cacheControl?: string;
}): Promise<UploadedImageAsset> {
  const lang: Language = input.language === 'ar' ? 'ar' : 'en';
  const currentUser = auth.currentUser;

  if (!currentUser || !currentUser.uid || !currentUser.emailVerified) {
    throw new Error(
      lang === 'ar'
        ? 'يجب تسجيل الدخول بحساب Google مفعّل قبل رفع الصور.'
        : 'Verified Google account authentication is required to upload images.'
    );
  }

  const check = await validateImageUploadStrict(input.fileOrBlob, input.maxBytes, {
    language: lang,
  });
  if (!check.ok) {
    throw new Error(check.message);
  }

  const compressed = await compressImageForUpload(input.fileOrBlob, check, {
    maxDimension: input.maxDimension ?? 1440,
    quality: input.quality ?? 0.82,
  });

  try {
    const assetRef = ref(storage, input.storagePath);
    await uploadBytes(assetRef, compressed.blob, {
      contentType: compressed.mimeType,
      cacheControl: input.cacheControl ?? 'public, max-age=31536000',
    });
    const url = await getDownloadURL(assetRef);
    return {
      url,
      storagePath: input.storagePath,
      mimeType: compressed.mimeType,
      fileSizeBytes: compressed.fileSizeBytes,
      storedIn: 'firebase-storage',
    };
  } catch (err) {
    if (!isStorageBucketUnavailableError(err)) {
      throw new Error(translateUploadError(err, lang));
    }

    // Fallback when Firebase Storage bucket hasn't been initialized in GCP project yet:
    // encode compressed raster JPEG/WEBP strictly within Firestore bounds.
    try {
      const encoded = await encodeValidatedImageDataUrl(compressed, {
        maxChars: input.maxInlineChars ?? 420_000,
        startDimension: Math.min(1280, input.maxDimension ?? 1200),
      });
      return {
        url: encoded.dataUrl,
        storagePath: '',
        mimeType: encoded.mimeType,
        fileSizeBytes: encoded.fileSizeBytes,
        storedIn: 'firestore-inline',
      };
    } catch {
      throw new Error(translateUploadError(err, lang));
    }
  }
}
