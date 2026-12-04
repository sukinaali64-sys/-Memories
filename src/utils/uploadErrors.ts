import { Language } from '../types';

export function isStorageBucketUnavailableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = String((err as { code?: unknown }).code || '').toLowerCase();
  const message = String((err as { message?: unknown }).message || '').toLowerCase();
  const serverResponse = String(
    (err as { serverResponse?: unknown }).serverResponse || ''
  ).toLowerCase();

  // Never mask actual security rules / permission denials as missing-bucket errors
  if (code === 'storage/unauthorized' || code === 'storage/unauthenticated') {
    return false;
  }

  if (
    code === 'storage/bucket-not-found' ||
    code === 'storage/project-not-found' ||
    code === 'storage/retry-limit-exceeded'
  ) {
    return true;
  }

  // Firebase Storage returns storage/unknown with 404 or network/CORS error when bucket isn't provisioned yet
  if (
    code === 'storage/unknown' ||
    message.includes('bucket') ||
    message.includes('does not exist') ||
    message.includes('not found') ||
    message.includes('404') ||
    message.includes('network error') ||
    serverResponse.includes('does not exist') ||
    serverResponse.includes('404')
  ) {
    return true;
  }

  return false;
}

export function translateUploadError(err: unknown, language: Language = 'en'): string {
  const isAr = language === 'ar';
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code || '').toLowerCase()
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  const lowerMsg = rawMessage.toLowerCase();

  if (
    code === 'storage/unauthorized' ||
    lowerMsg.includes('permission-denied') ||
    lowerMsg.includes('insufficient permissions')
  ) {
    return isAr
      ? 'تم رفض الرفع: تأكد من تسجيل الدخول بحساب Google المفعّل وأن المسار مسموح لحسابك.'
      : 'Upload denied by security rules. Ensure you are signed in with a verified account and own this resource.';
  }
  if (code === 'storage/unauthenticated') {
    return isAr
      ? 'يجب تسجيل الدخول بحساب Google المفعّل قبل رفع الصور.'
      : 'Please sign in with your verified Google account before uploading.';
  }
  if (code === 'storage/bucket-not-found' || lowerMsg.includes('does not exist')) {
    return isAr
      ? 'خدمة Firebase Storage غير مفعّلة بعد في المشروع (Bucket غير موجود).'
      : 'Firebase Storage bucket is not initialized yet in this Firebase project.';
  }
  if (code === 'storage/quota-exceeded') {
    return isAr
      ? 'تم تجاوز حصة التخزين المتاحة في Firebase حالياً.'
      : 'Firebase Storage quota has been exceeded.';
  }
  if (code === 'storage/canceled') {
    return isAr ? 'تم إلغاء عملية رفع الملف.' : 'File upload was canceled.';
  }
  if (code === 'storage/retry-limit-exceeded' || lowerMsg.includes('network')) {
    return isAr
      ? 'تعذّر الاتصال بخدمة التخزين. تحقّق من الاتصال بالإنترنت وحاول مجدداً.'
      : 'Network timeout reaching upload service. Please check your connection and try again.';
  }
  if (rawMessage) return rawMessage;

  return isAr
    ? 'تعذّر رفع الملف. يرجى المحاولة مرة أخرى.'
    : 'Upload failed. Please try again.';
}
