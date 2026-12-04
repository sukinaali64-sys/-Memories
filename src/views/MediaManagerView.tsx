import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { getPageTransition, getSpringTransition } from '../motionConfig';
import { UserMediaRecord, UserMediaScope } from '../types';
import { ArchiveImage } from '../components/ArchiveImage';
import { IosBackButton, IosNavIconButton } from '../components/IosNavIcons';

type MediaFilter = 'all' | UserMediaScope;

export const MediaManagerView: React.FC = () => {
  const {
    language,
    activeAppearance,
    isOwnerAuthed,
    isUserAuthed,
    isUserBanned,
    currentParticipantSummary,
    userMedia,
    deleteUploadedMedia,
    navigate,
  } = useApp();

  const t = COPY[language].mediaManager;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const myUid = currentParticipantSummary?.uid || '';

  const [filter, setFilter] = useState<MediaFilter>('all');
  const [confirmTarget, setConfirmTarget] = useState<UserMediaRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<UserMediaRecord | null>(null);

  // Scoped cleanly: non-owners only ever see their own uploaded media
  const scopedItems = useMemo(() => {
    const owned = isOwnerAuthed ? userMedia : userMedia.filter((m) => m.ownerUid === myUid);
    if (filter === 'all') return owned;
    if (filter === 'chat_wallpaper') {
      return owned.filter((m) => m.scope === 'chat_wallpaper' || m.scope === 'account_wallpaper');
    }
    return owned.filter((m) => m.scope === filter);
  }, [userMedia, isOwnerAuthed, myUid, filter]);

  const scopeLabel = (scope: UserMediaScope) => {
    switch (scope) {
      case 'profile_photo':
        return t.scopePhoto;
      case 'chat_image':
        return t.scopeChat;
      case 'group_avatar':
        return t.scopeGroup;
      case 'chat_wallpaper':
        return t.scopeWallpaper;
      case 'account_wallpaper':
        return t.scopeAccountWallpaper;
      case 'avatar':
        return t.scopeAvatar;
      default:
        return t.scopePhoto;
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await deleteUploadedMedia(confirmTarget);
      setConfirmTarget(null);
      setToast(t.deletedToast);
      window.setTimeout(() => setToast(null), 3400);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete image.');
    } finally {
      setDeleting(false);
    }
  };

  if ((!isOwnerAuthed && !isUserAuthed) || isUserBanned) {
    return (
      <div className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto px-4 py-6 gap-4">
        <header className="flex items-center gap-2">
          <IosBackButton onClick={() => navigate('profile')} ariaLabel="Back" />
          <h1 className="text-title-lg">{t.title}</h1>
        </header>
        <div className="rounded-[24px] ios-glass-card p-6 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-[32px] opacity-70" aria-hidden="true">
            photo_library
          </span>
          <p className="text-body-md archive-secondary max-w-sm">
            {isUserBanned ? COPY[language].userSettings.suspendedMsg : t.signInRequired}
          </p>
          {!isUserBanned && (
            <button
              type="button"
              onClick={() => navigate('owner-login')}
              className="px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer ios-pressable"
            >
              {COPY[language].auth.continueGoogle}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto relative">
      {/* iOS Glass Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 ios-glass-header">
        <div className="flex items-center gap-2 min-w-0">
          <IosBackButton onClick={() => navigate('profile')} ariaLabel="Back" />
          <h1 className="text-title-lg truncate text-light-on-surface dark:text-dark-on-surface">
            {t.title}
          </h1>
        </div>
        <span className="text-label-sm archive-secondary tabular-nums">
          {scopedItems.length}
        </span>
      </header>

      <main className="flex-1 px-4 pt-4 pb-24 flex flex-col gap-4">
        <p className="text-body-md archive-secondary">{t.subtitle}</p>

        {/* Scope Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {(
            [
              { id: 'all', label: t.filterAll },
              { id: 'profile_photo', label: t.filterPhotos },
              { id: 'chat_image', label: t.filterChat },
              { id: 'group_avatar', label: t.filterGroups },
              { id: 'chat_wallpaper', label: t.filterWallpapers },
              { id: 'avatar', label: t.filterAvatars },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`px-3.5 py-1.5 rounded-full text-label-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                filter === chip.id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'ios-glass-pill'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={fade}
              className="rounded-[16px] ios-glass-card bg-light-primary/90 dark:bg-dark-primary/90 text-light-on-primary dark:text-dark-on-primary px-4 py-3 text-label-md flex items-center justify-between"
            >
              <span>{toast}</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                check_circle
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {errorMsg && (
          <div className="rounded-[16px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-4 py-3 text-label-md">
            {errorMsg}
          </div>
        )}

        {scopedItems.length === 0 ? (
          <div className="rounded-[24px] ios-glass-card p-8 text-center flex flex-col items-center gap-2.5 mt-4">
            <span className="material-symbols-outlined text-[34px] opacity-60" aria-hidden="true">
              imagesmode
            </span>
            <h2 className="text-title-md">{t.emptyTitle}</h2>
            <p className="text-body-md archive-secondary max-w-xs">{t.emptyDesc}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {scopedItems.map((media) => (
              <div
                key={media.id}
                className="rounded-[20px] ios-glass-card overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => setPreviewItem(media)}
                  className="aspect-square w-full overflow-hidden bg-light-surface-container dark:bg-dark-surface-container-high cursor-pointer"
                >
                  <ArchiveImage
                    src={media.imageUrl}
                    alt={media.title}
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="p-2.5 flex flex-col gap-1.5 flex-1 justify-between">
                  <div className="flex flex-col min-w-0">
                    <span className="text-label-lg truncate">{media.title}</span>
                    <span className="text-[11px] archive-secondary truncate">
                      {scopeLabel(media.scope)} · {Math.max(1, Math.round(media.fileSizeBytes / 1024))} KB
                    </span>
                  </div>
                  {(media.ownerUid === myUid || isOwnerAuthed) && (
                    <button
                      type="button"
                      onClick={() => setConfirmTarget(media)}
                      className="w-full py-1.5 rounded-full ios-glass-pill text-label-sm text-light-error dark:text-dark-error hover:bg-light-error-container/30 transition-colors cursor-pointer inline-flex items-center justify-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        delete
                      </span>
                      <span>{t.deleteBtn}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Lightbox Image Preview */}
      <AnimatePresence>
        {previewItem && (
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => setPreviewItem(null)}
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          >
            <div className="absolute top-4 end-4">
              <IosNavIconButton
                onClick={() => setPreviewItem(null)}
                ariaLabel="Close"
                className="text-white"
              >
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  close
                </span>
              </IosNavIconButton>
            </div>
            <img
              src={previewItem.imageUrl}
              alt={previewItem.title}
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[86vh] rounded-[20px] object-contain shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Permanent Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmTarget && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t.confirmTitle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => !deleting && setConfirmTarget(null)}
            className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
              className="rounded-[26px] ios-glass-modal p-5 w-full max-w-sm flex flex-col gap-3.5 text-light-on-surface dark:text-dark-on-surface"
            >
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-[14px] overflow-hidden shrink-0">
                  <ArchiveImage src={confirmTarget.imageUrl} alt={confirmTarget.title} />
                </div>
                <div className="flex flex-col min-w-0">
                  <h2 className="text-title-md font-medium">{t.confirmTitle}</h2>
                  <span className="text-label-sm archive-secondary truncate">
                    {confirmTarget.title}
                  </span>
                </div>
              </div>
              <p className="text-body-md archive-secondary">{t.confirmDesc}</p>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmTarget(null)}
                  className="px-4 py-2 rounded-full ios-glass-pill text-label-md cursor-pointer disabled:opacity-50"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 rounded-full bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-label-md cursor-pointer disabled:opacity-60"
                >
                  {deleting ? t.deletingBtn : t.deleteBtn}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
