import { Language } from '../types';

export type AllowedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';
export type AllowedImageExt = 'jpg' | 'png' | 'webp';

export type ImageValidationFailureReason =
  | 'empty_file'
  | 'file_too_large'
  | 'unsupported_mime'
  | 'invalid_magic_bytes'
  | 'malicious_content'
  | 'corrupted_image';

export type ImageValidationResult =
  | {
      ok: true;
      mimeType: AllowedImageMime;
      ext: AllowedImageExt;
      fileSizeBytes: number;
    }
  | {
      ok: false;
      reason: ImageValidationFailureReason;
      message: string;
    };

const DANGEROUS_EXTENSIONS = [
  'svg',
  'svgz',
  'html',
  'htm',
  'xhtml',
  'js',
  'mjs',
  'cjs',
  'ts',
  'exe',
  'dll',
  'bat',
  'cmd',
  'sh',
  'php',
  'py',
  'pl',
  'rb',
  'jar',
  'zip',
  'pdf',
];

const SAFE_IMAGE_MIMES = new Set<string>([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/webp',
]);

function getMsg(
  lang: Language,
  en: string,
  ar: string
): string {
  return lang === 'ar' ? ar : en;
}

/**
 * Inspect raw binary file header magic bytes to determine real format
 * and detect disguised SVG/HTML/Script/Executable payloads.
 */
export function inspectImageMagicBytes(
  bytes: Uint8Array
): { mimeType: AllowedImageMime; ext: AllowedImageExt } | { dangerous: boolean } | null {
  if (!bytes || bytes.length < 12) return null;

  // Reject executable & archive signatures immediately (MZ, ELF, Mach-O, ZIP, PDF)
  if (
    (bytes[0] === 0x4d && bytes[1] === 0x5a) || // PE/EXE "MZ"
    (bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) || // ELF
    (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) || // ZIP/JAR
    (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) // %PDF
  ) {
    return { dangerous: true };
  }

  // Reject text-based XML / SVG / HTML / script payloads even if renamed to .png/.jpg
  const headerAscii = Array.from(bytes.slice(0, Math.min(bytes.length, 64)))
    .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ' '))
    .join('')
    .trimStart()
    .toLowerCase();

  if (
    headerAscii.startsWith('<svg') ||
    headerAscii.startsWith('<?xml') ||
    headerAscii.startsWith('<html') ||
    headerAscii.startsWith('<!doctype') ||
    headerAscii.startsWith('<script') ||
    headerAscii.includes('<svg') ||
    headerAscii.includes('<script')
  ) {
    return { dangerous: true };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mimeType: 'image/jpeg', ext: 'jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mimeType: 'image/png', ext: 'png' };
  }

  // WEBP: "RIFF" [4 bytes] "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mimeType: 'image/webp', ext: 'webp' };
  }

  return null;
}

/**
 * Full strict image validation (extension, declared MIME, size ceiling, magic-byte inspection,
 * and optional browser bitmap decode verification).
 */
export async function validateImageUploadStrict(
  fileOrBlob: File | Blob,
  maxBytes: number,
  options?: { skipDecodeCheck?: boolean; language?: Language }
): Promise<ImageValidationResult> {
  const lang: Language = options?.language === 'ar' ? 'ar' : 'en';

  if (!fileOrBlob || fileOrBlob.size <= 0) {
    return {
      ok: false,
      reason: 'empty_file',
      message: getMsg(lang, 'Selected file is empty.', 'الملف المختار فارغ.'),
    };
  }

  if (fileOrBlob.size > maxBytes) {
    const mb = Math.max(1, Math.round((maxBytes / (1024 * 1024)) * 10) / 10);
    return {
      ok: false,
      reason: 'file_too_large',
      message: getMsg(
        lang,
        `Image exceeds the ${mb} MB size limit.`,
        `حجم الصورة يتجاوز الحد المسموح (${mb} ميجابايت).`
      ),
    };
  }

  // Check file name extension when File is provided
  const fileName = 'name' in fileOrBlob && typeof fileOrBlob.name === 'string' ? fileOrBlob.name : '';
  if (fileName) {
    const parts = fileName.toLowerCase().split('.');
    const ext = parts.length > 1 ? parts.pop()! : '';
    if (DANGEROUS_EXTENSIONS.includes(ext)) {
      return {
        ok: false,
        reason: 'malicious_content',
        message: getMsg(
          lang,
          'Executable, SVG, PDF, and script files are blocked for security.',
          'ملفات التنفيذ وSVG وPDF والسكربتات محظورة لأسباب أمنية.'
        ),
      };
    }
    if (ext && !['jpg', 'jpeg', 'jfif', 'png', 'webp'].includes(ext)) {
      return {
        ok: false,
        reason: 'unsupported_mime',
        message: getMsg(
          lang,
          'Only JPG, PNG, and WEBP images are supported.',
          'صيغ الصور المدعومة هي JPG وPNG وWEBP فقط.'
        ),
      };
    }
  }

  // Check declared MIME when provided (block image/svg+xml, text/html, application/*)
  if (fileOrBlob.type) {
    const lowerMime = fileOrBlob.type.toLowerCase();
    if (lowerMime.includes('svg') || lowerMime.includes('html') || lowerMime.includes('script')) {
      return {
        ok: false,
        reason: 'malicious_content',
        message: getMsg(
          lang,
          'SVG and HTML payloads are blocked for security.',
          'ملفات SVG وHTML محظورة لأسباب أمنية.'
        ),
      };
    }
    if (!SAFE_IMAGE_MIMES.has(lowerMime)) {
      return {
        ok: false,
        reason: 'unsupported_mime',
        message: getMsg(
          lang,
          'Unsupported image format. Please select a JPG, PNG, or WEBP image.',
          'صيغة الملف غير مدعومة. يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP.'
        ),
      };
    }
  }

  // Inspect actual binary header bytes
  const headBuf = await fileOrBlob.slice(0, 128).arrayBuffer();
  const bytes = new Uint8Array(headBuf);
  const inspected = inspectImageMagicBytes(bytes);

  if (!inspected) {
    return {
      ok: false,
      reason: 'invalid_magic_bytes',
      message: getMsg(
        lang,
        'File signature does not match a valid JPG, PNG, or WEBP image.',
        'محتوى الملف لا يطابق صورة صالحة بصيغة JPG أو PNG أو WEBP.'
      ),
    };
  }

  if ('dangerous' in inspected) {
    return {
      ok: false,
      reason: 'malicious_content',
      message: getMsg(
        lang,
        'Suspicious or non-image binary signature detected and blocked.',
        'تم اكتشاف محتوى غير آمن أو غير صالح كصورة وتم حظره.'
      ),
    };
  }

  // Note: Many phones/messaging apps export WEBP/PNG files with a .jpg name or generic image/jpeg MIME.
  // Because we already verified magic bytes match a safe raster format (JPEG/PNG/WEBP) AND
  // optionally verify bitmap decoding below, normalize to the real inspected MIME cleanly.

  // Browser decode verification to catch malformed/truncated image bodies
  if (!options?.skipDecodeCheck && typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(fileOrBlob);
      const validDims =
        bitmap.width > 0 && bitmap.height > 0 && bitmap.width <= 16000 && bitmap.height <= 16000;
      bitmap.close();
      if (!validDims) {
        return {
          ok: false,
          reason: 'corrupted_image',
          message: getMsg(
            lang,
            'Image dimensions are invalid or exceed supported bounds.',
            'أبعاد الصورة غير صالحة أو تتجاوز الحد المدعوم.'
          ),
        };
      }
    } catch {
      return {
        ok: false,
        reason: 'corrupted_image',
        message: getMsg(
          lang,
          'Image file appears corrupted or unreadable.',
          'تعذّر قراءة الصورة لأنها تالفة أو غير صالحة.'
        ),
      };
    }
  }

  return {
    ok: true,
    mimeType: inspected.mimeType,
    ext: inspected.ext,
    fileSizeBytes: fileOrBlob.size,
  };
}

export interface CompressedImageResult {
  blob: Blob;
  mimeType: AllowedImageMime;
  ext: AllowedImageExt;
  fileSizeBytes: number;
}

/**
 * Resizes and compresses validated JPG/PNG/WEBP uploads on-device before uploading
 * so mobile pages render lightweight screen-appropriate images and save bandwidth.
 */
export async function compressImageForUpload(
  fileOrBlob: File | Blob,
  validated: { mimeType: AllowedImageMime; ext: AllowedImageExt; fileSizeBytes: number },
  options?: { maxDimension?: number; quality?: number }
): Promise<CompressedImageResult> {
  const maxDim = Math.max(128, Math.min(2400, options?.maxDimension ?? 1440));
  const quality = Math.max(0.45, Math.min(0.92, options?.quality ?? 0.82));

  // Safe non-DOM / Node environment fallback
  if (
    typeof document === 'undefined' ||
    typeof createImageBitmap !== 'function' ||
    typeof HTMLCanvasElement === 'undefined'
  ) {
    return {
      blob: fileOrBlob,
      mimeType: validated.mimeType,
      ext: validated.ext,
      fileSizeBytes: validated.fileSizeBytes,
    };
  }

  try {
    const bitmap = await createImageBitmap(fileOrBlob);
    const { width, height } = bitmap;

    if (width <= 0 || height <= 0) {
      bitmap.close();
      return {
        blob: fileOrBlob,
        mimeType: validated.mimeType,
        ext: validated.ext,
        fileSizeBytes: validated.fileSizeBytes,
      };
    }

    const largestSide = Math.max(width, height);
    const needsResize = largestSide > maxDim;
    const isAlreadyCompact =
      !needsResize &&
      validated.fileSizeBytes <= 280 * 1024 &&
      (validated.mimeType === 'image/webp' || validated.mimeType === 'image/png');

    if (isAlreadyCompact) {
      bitmap.close();
      return {
        blob: fileOrBlob,
        mimeType: validated.mimeType,
        ext: validated.ext,
        fileSizeBytes: validated.fileSizeBytes,
      };
    }

    const scale = needsResize ? maxDim / largestSide : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return {
        blob: fileOrBlob,
        mimeType: validated.mimeType,
        ext: validated.ext,
        fileSizeBytes: validated.fileSizeBytes,
      };
    }

    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    // Prefer WebP for modern size reduction; fall back to JPEG if WebP encoding isn't supported
    const encodeBlob = (mime: AllowedImageMime): Promise<Blob | null> =>
      new Promise((resolve) => {
        canvas.toBlob((out) => resolve(out), mime, quality);
      });

    let encoded = await encodeBlob('image/webp');
    let outMime: AllowedImageMime = 'image/webp';
    let outExt: AllowedImageExt = 'webp';

    if (!encoded || encoded.type !== 'image/webp') {
      encoded = await encodeBlob('image/jpeg');
      outMime = 'image/jpeg';
      outExt = 'jpg';
    }

    if (encoded && encoded.size > 0 && (needsResize || encoded.size < validated.fileSizeBytes)) {
      return {
        blob: encoded,
        mimeType: outMime,
        ext: outExt,
        fileSizeBytes: encoded.size,
      };
    }
  } catch {
    // Fall back safely to validated original bytes
  }

  return {
    blob: fileOrBlob,
    mimeType: validated.mimeType,
    ext: validated.ext,
    fileSizeBytes: validated.fileSizeBytes,
  };
}

function blobToBase64DataUrl(blob: Blob, expectedMime: AllowedImageMime): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      // Ensure clean canonical data:image/(jpeg|png|webp);base64,... prefix
      const commaIdx = raw.indexOf(',');
      if (commaIdx < 0) {
        reject(new Error('Failed to encode image bytes.'));
        return;
      }
      const b64 = raw.slice(commaIdx + 1).replace(/\s+/g, '');
      resolve(`data:${expectedMime};base64,${b64}`);
    };
    reader.onerror = () => reject(new Error('Failed to read compressed image bytes.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Re-encodes and strictly size-bounds a validated raster image into a safe
 * data:image/(webp|jpeg|png);base64,... URL when cloud Storage bucket is unavailable.
 */
export async function encodeValidatedImageDataUrl(
  compressed: CompressedImageResult,
  options?: { maxChars?: number; startDimension?: number }
): Promise<{ dataUrl: string; mimeType: AllowedImageMime; fileSizeBytes: number }> {
  const maxChars = Math.max(32_000, Math.min(580_000, options?.maxChars ?? 420_000));
  const rawLimitBytes = Math.floor((maxChars * 3) / 4) - 64;

  if (compressed.blob.size <= rawLimitBytes) {
    const dataUrl = await blobToBase64DataUrl(compressed.blob, compressed.mimeType);
    if (dataUrl.length <= maxChars) {
      return {
        dataUrl,
        mimeType: compressed.mimeType,
        fileSizeBytes: compressed.blob.size,
      };
    }
  }

  const attempts: Array<{ maxDim: number; quality: number }> = [
    { maxDim: options?.startDimension ?? 1200, quality: 0.78 },
    { maxDim: 960, quality: 0.7 },
    { maxDim: 768, quality: 0.62 },
    { maxDim: 560, quality: 0.56 },
    { maxDim: 400, quality: 0.52 },
  ];

  let candidate = compressed;
  for (const step of attempts) {
    candidate = await compressImageForUpload(
      compressed.blob,
      {
        mimeType: compressed.mimeType,
        ext: compressed.ext,
        fileSizeBytes: compressed.blob.size,
      },
      { maxDimension: step.maxDim, quality: step.quality }
    );
    if (candidate.blob.size <= rawLimitBytes) {
      const dataUrl = await blobToBase64DataUrl(candidate.blob, candidate.mimeType);
      if (dataUrl.length <= maxChars) {
        return {
          dataUrl,
          mimeType: candidate.mimeType,
          fileSizeBytes: candidate.blob.size,
        };
      }
    }
  }

  const finalUrl = await blobToBase64DataUrl(candidate.blob, candidate.mimeType);
  if (finalUrl.length > maxChars) {
    throw new Error('Compressed image still exceeds safe storage document bounds.');
  }
  return {
    dataUrl: finalUrl,
    mimeType: candidate.mimeType,
    fileSizeBytes: candidate.blob.size,
  };
}
