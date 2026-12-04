import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/initialData';
import { COPY } from '../data/i18n';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import {
  deleteStorageAsset,
  uploadImageAssetToStorage,
} from '../services/appearanceFirestore';
import { translateUploadError } from '../services/mediaUpload';
import { uploadUserAvatarToStorage } from '../services/userFirestore';
import { validateImageUploadStrict } from '../utils/fileValidation';
import { getPageTransition, getSpringTransition } from '../motionConfig';
import { IosNavIconButton } from './IosNavIcons';

interface ProfileAvatarModalProps {
  open: boolean;
  onClose: () => void;
  scope?: 'owner' | 'user';
  onSaved?: (kind: 'saved' | 'reset') => void;
}

const CROP_SIZE = 240;
const EXPORT_SIZE = 512;

export const ProfileAvatarModal: React.FC<ProfileAvatarModalProps> = ({
  open,
  onClose,
  scope,
  onSaved,
}) => {
  const {
    language,
    activeAppearance,
    resolvedAvatarUrl,
    isOwnerAuthed,
    isUserAuthed,
    isUserBanned,
    currentUserProfile,
    sitePolicy,
    ownerUid,
    updateProfileAvatar,
    updateCurrentUserSettings,
    navigate,
  } = useApp();

  const resolvedScope: 'owner' | 'user' =
    scope || (isUserAuthed && !isOwnerAuthed ? 'user' : 'owner');

  const t = COPY[language].avatarModal;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imgElementRef = useRef<HTMLImageElement | null>(null);
  const dragOriginRef = useRef<{ pointerX: number; pointerY: number; panX: number; panY: number } | null>(
    null
  );

  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [zoom, setZoom] = useState<number>(1.05);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canUpload =
    resolvedScope === 'owner'
      ? isOwnerAuthed && Boolean(ownerUid)
      : isUserAuthed && !isUserBanned && Boolean(currentUserProfile) && sitePolicy.allowUserAvatarUpload;

  const isDisabledByPolicy =
    resolvedScope === 'user' && isUserAuthed && !sitePolicy.allowUserAvatarUpload;

  useEffect(() => {
    if (!open) {
      if (sourceUrl && sourceUrl.startsWith('blob:')) {
        URL.revokeObjectURL(sourceUrl);
      }
      setSourceUrl('');
      setErrorMsg(null);
      setZoom(1.05);
      setPan({ x: 0, y: 0 });
      setNaturalSize({ w: 0, h: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const maxBytes = (resolvedScope === 'user' ? sitePolicy.maxUploadSizeMb : 8) * 1024 * 1024;
    const check = await validateImageUploadStrict(file, maxBytes, { language });
    if (!check.ok) {
      setErrorMsg(
        check.reason === 'file_too_large'
          ? resolvedScope === 'user'
            ? `${t.fileTooLarge} (${sitePolicy.maxUploadSizeMb} MB)`
            : t.fileTooLarge
          : check.message || t.invalidType
      );
      return;
    }

    if (sourceUrl && sourceUrl.startsWith('blob:')) {
      URL.revokeObjectURL(sourceUrl);
    }

    const nextBlob = URL.createObjectURL(file);
    setSourceUrl(nextBlob);
    setZoom(1.1);
    setPan({ x: 0, y: 0 });
    setErrorMsg(null);
  };

  const baseScale =
    naturalSize.w > 0 && naturalSize.h > 0
      ? Math.max(CROP_SIZE / naturalSize.w, CROP_SIZE / naturalSize.h)
      : 1;
  const renderedW = naturalSize.w * baseScale * zoom;
  const renderedH = naturalSize.h * baseScale * zoom;
  const maxPanX = Math.max(0, (renderedW - CROP_SIZE) / 2);
  const maxPanY = Math.max(0, (renderedH - CROP_SIZE) / 2);

  const clampPan = (x: number, y: number) => ({
    x: Math.max(-maxPanX, Math.min(maxPanX, x)),
    y: Math.max(-maxPanY, Math.min(maxPanY, y)),
  });

  useEffect(() => {
    setPan((prev) => clampPan(prev.x, prev.y));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, naturalSize.w, naturalSize.h]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sourceUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOriginRef.current) return;
    const dx = e.clientX - dragOriginRef.current.pointerX;
    const dy = e.clientY - dragOriginRef.current.pointerY;
    setPan(clampPan(dragOriginRef.current.panX + dx, dragOriginRef.current.panY + dy));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragOriginRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      dragOriginRef.current = null;
    }
  };

  const renderCroppedBlob = async (): Promise<Blob> => {
    const img = imgElementRef.current;
    if (!img || !naturalSize.w || !naturalSize.h) {
      throw new Error('Image preview is not ready yet.');
    }
    const canvas = document.createElement('canvas');
    canvas.width = EXPORT_SIZE;
    canvas.height = EXPORT_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable.');

    const ratio = EXPORT_SIZE / CROP_SIZE;
    const drawW = renderedW * ratio;
    const drawH = renderedH * ratio;
    const drawX = EXPORT_SIZE / 2 - drawW / 2 + pan.x * ratio;
    const drawY = EXPORT_SIZE / 2 - drawH / 2 + pan.y * ratio;

    ctx.clearRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to generate cropped image.'));
        },
        'image/jpeg',
        0.92
      );
    });
  };

  const handleSaveCroppedAvatar = async () => {
    if (!canUpload || !ownerUid || !sourceUrl) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const croppedBlob = await renderCroppedBlob();
      if (resolvedScope === 'owner') {
        const oldStoragePath = activeAppearance.profileAvatarStoragePath;
        const uploaded = await uploadImageAssetToStorage(
          croppedBlob,
          'avatars',
          ownerUid,
          'jpg',
          language
        );
        await setDoc(doc(db, 'user_media', `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`), {
          ownerUid,
          scope: 'avatar',
          conversationId: '',
          messageId: '',
          photoDocId: '',
          title: 'Owner Profile Picture',
          imageUrl: uploaded.url,
          storagePath: uploaded.storagePath,
          mimeType: 'image/jpeg',
          fileSizeBytes: croppedBlob.size,
          visibility: 'public',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await updateProfileAvatar(uploaded.url, uploaded.storagePath);
        if (oldStoragePath && oldStoragePath !== uploaded.storagePath) {
          await deleteStorageAsset(oldStoragePath).catch(() => {});
        }
      } else {
        const oldStoragePath = currentUserProfile?.avatarStoragePath || '';
        const uploaded = await uploadUserAvatarToStorage(
          croppedBlob,
          ownerUid,
          sitePolicy.maxUploadSizeMb,
          'jpg',
          language
        );
        await updateCurrentUserSettings({
          avatarUrl: uploaded.url,
          avatarStoragePath: uploaded.storagePath,
        });
        if (oldStoragePath && oldStoragePath !== uploaded.storagePath) {
          await deleteStorageAsset(oldStoragePath).catch(() => {});
        }
      }
      onSaved?.('saved');
      onClose();
    } catch (err) {
      setErrorMsg(translateUploadError(err, language));
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    if (resolvedScope === 'owner') {
      if (!isOwnerAuthed || !ownerUid) return;
      setSaving(true);
      setErrorMsg(null);
      try {
        const oldStoragePath = activeAppearance.profileAvatarStoragePath;
        await updateProfileAvatar('', '');
        if (oldStoragePath) {
          await deleteStorageAsset(oldStoragePath).catch(() => {});
        }
        onSaved?.('reset');
        onClose();
      } catch (err) {
        setErrorMsg(translateUploadError(err, language));
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!isUserAuthed || isUserBanned || !currentUserProfile) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const oldStoragePath = currentUserProfile.avatarStoragePath;
      await updateCurrentUserSettings({ avatarUrl: '', avatarStoragePath: '' });
      if (oldStoragePath) {
        await deleteStorageAsset(oldStoragePath).catch(() => {});
      }
      onSaved?.('reset');
      onClose();
    } catch (err) {
      setErrorMsg(translateUploadError(err, language));
    } finally {
      setSaving(false);
    }
  };

  const hasCustomAvatar =
    resolvedScope === 'owner'
      ? Boolean(activeAppearance.profileAvatarUrl)
      : Boolean(currentUserProfile?.avatarUrl);

  const displayPreviewUrl =
    sourceUrl ||
    (resolvedScope === 'user'
      ? currentUserProfile?.avatarUrl || IMAGES.profilePortrait
      : resolvedAvatarUrl || IMAGES.profilePortrait);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={fade}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={spring}
            onClick={(e) => e.stopPropagation()}
            className="rounded-[28px] ios-glass-modal p-5 w-full max-w-md max-h-[92vh] overflow-y-auto text-light-on-surface dark:text-dark-on-surface flex flex-col gap-4"
          >
            <header className="flex items-center justify-between">
              <h2 className="text-title-lg">{t.title}</h2>
              <IosNavIconButton onClick={onClose} ariaLabel="Close">
                <span className="material-symbols-outlined text-[20px] opacity-75" aria-hidden="true">
                  close
                </span>
              </IosNavIconButton>
            </header>

            {isDisabledByPolicy ? (
              <div className="rounded-[20px] ios-glass-card p-5 text-center flex flex-col items-center gap-3">
                <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                  block
                </span>
                <p className="text-body-md archive-secondary">{t.disabledByOwnerHint}</p>
              </div>
            ) : !canUpload ? (
              <div className="rounded-[20px] ios-glass-card p-5 text-center flex flex-col items-center gap-3">
                <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                  lock
                </span>
                <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t.ownerOnlyHint}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('owner-login');
                  }}
                  className="px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer ios-pressable"
                >
                  {t.ownerSignInBtn}
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-col items-center gap-2.5">
                  <div
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                    style={{ width: CROP_SIZE, height: CROP_SIZE }}
                    className={`relative rounded-full overflow-hidden border-2 border-white/60 dark:border-white/25 shadow-lg bg-light-surface-container dark:bg-dark-surface-container-high touch-none select-none ${
                      sourceUrl ? 'cursor-grab active:cursor-grabbing' : ''
                    }`}
                  >
                    {sourceUrl ? (
                      <img
                        ref={imgElementRef}
                        src={sourceUrl}
                        alt="Avatar crop preview"
                        draggable={false}
                        onLoad={(e) => {
                          const el = e.currentTarget;
                          setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
                        }}
                        style={{
                          width: renderedW || CROP_SIZE,
                          height: renderedH || CROP_SIZE,
                          maxWidth: 'none',
                          transform: `translate3d(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px), 0)`,
                        }}
                        className="absolute top-1/2 left-1/2 pointer-events-none select-none"
                      />
                    ) : (
                      <img
                        src={displayPreviewUrl}
                        alt="Current avatar"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                    {sourceUrl && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/40 pointer-events-none"
                      />
                    )}
                  </div>
                  <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline text-center">
                    {sourceUrl
                      ? t.dragHint
                      : `${t.selectPrompt} · Max ${
                          resolvedScope === 'user' ? sitePolicy.maxUploadSizeMb : 8
                        } MB`}
                  </span>
                </div>

                {sourceUrl && (
                  <div className="rounded-[18px] ios-glass-pill p-3.5 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-label-md">{t.zoomLabel}</span>
                      <span className="text-label-sm archive-secondary tabular-nums">
                        {zoom.toFixed(2)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={0.02}
                      value={zoom}
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="w-full accent-light-primary dark:accent-dark-primary cursor-pointer"
                    />
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setZoom(1.1);
                          setPan({ x: 0, y: 0 });
                        }}
                        className="text-label-sm archive-secondary underline cursor-pointer"
                      >
                        {t.recenterBtn}
                      </button>
                      <span className="text-label-sm archive-secondary">
                        {EXPORT_SIZE}×{EXPORT_SIZE}
                      </span>
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <div className="rounded-[12px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-3.5 py-2 text-label-sm">
                    {errorMsg}
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,.jfif"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-2.5 px-4 rounded-full ios-glass-pill text-label-md inline-flex items-center justify-center gap-2 cursor-pointer ios-pressable"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      add_photo_alternate
                    </span>
                    <span>{sourceUrl ? t.chooseAnotherBtn : t.uploadBtn}</span>
                  </button>

                  {sourceUrl && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSaveCroppedAvatar}
                      className="w-full py-2.5 px-4 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer disabled:opacity-60 ios-pressable"
                    >
                      {saving ? t.savingBtn : t.applySaveBtn}
                    </button>
                  )}

                  {hasCustomAvatar && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleResetDefault}
                      className="w-full py-2 px-4 rounded-full text-label-md text-light-error dark:text-dark-error hover:bg-light-error-container/30 dark:hover:bg-dark-error-container/30 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {t.resetDefaultBtn}
                    </button>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
