import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { COPY } from '../../data/i18n';
import { IMAGES } from '../../data/initialData';
import { getPageTransition, getSpringTransition } from '../../motionConfig';
import { ChatParticipantSummary } from '../../types';
import { ArchiveImage } from '../ArchiveImage';
import { IosNavIconButton } from '../IosNavIcons';

interface ChatUserProfileModalProps {
  open: boolean;
  user: ChatParticipantSummary | null;
  onClose: () => void;
  onStartDm?: (user: ChatParticipantSummary) => Promise<void> | void;
  onStatusToast?: (msg: string) => void;
}

export const ChatUserProfileModal: React.FC<ChatUserProfileModalProps> = ({
  open,
  user,
  onClose,
  onStartDm,
  onStatusToast,
}) => {
  const {
    language,
    activeAppearance,
    currentParticipantSummary,
    isUserBlockedByMe,
    hasBlockedMe,
    isPairBlocked,
    blockUser,
    unblockUser,
  } = useApp();

  const t = COPY[language].messages;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const [confirmingBlock, setConfirmingBlock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmingBlock(false);
      setBusy(false);
      setErrorMsg(null);
    }
  }, [open, user?.uid]);

  const myUid = currentParticipantSummary?.uid || '';
  const isMe = Boolean(user && user.uid === myUid);
  const blockedByMe = user ? isUserBlockedByMe(user.uid) : false;
  const blockedMe = user ? hasBlockedMe(user.uid) : false;
  const pairBlocked = user ? isPairBlocked(user.uid) : false;

  const handleConfirmBlock = async () => {
    if (!user || isMe) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await blockUser(user);
      setConfirmingBlock(false);
      onStatusToast?.(t.blockSuccessToast);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to block user.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnblock = async () => {
    if (!user || isMe) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await unblockUser(user.uid);
      onStatusToast?.(t.unblockSuccessToast);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to unblock user.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && user && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t.userProfileTitle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={fade}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={spring}
            onClick={(e) => e.stopPropagation()}
            className="rounded-[28px] ios-glass-modal p-5 w-full max-w-sm flex flex-col gap-4 text-light-on-surface dark:text-dark-on-surface"
          >
            <header className="flex items-center justify-between">
              <h2 className="text-title-lg">{t.userProfileTitle}</h2>
              <IosNavIconButton onClick={onClose} ariaLabel={t.closeBtn}>
                <span className="material-symbols-outlined text-[20px] opacity-75" aria-hidden="true">
                  close
                </span>
              </IosNavIconButton>
            </header>

            <div className="rounded-[22px] ios-glass-card p-4 flex flex-col items-center text-center gap-2.5">
              <div className="w-20 h-20 rounded-full overflow-hidden border border-white/45 dark:border-white/15 shrink-0">
                <ArchiveImage
                  src={user.avatarUrl || IMAGES.profilePortrait}
                  alt={user.displayName}
                />
              </div>
              <div className="flex flex-col items-center gap-1 min-w-0 max-w-full">
                <div className="flex items-center gap-1.5 justify-center flex-wrap">
                  <span className="text-title-lg font-medium truncate max-w-[230px]">
                    {user.displayName}
                  </span>
                  {user.isOwner && (
                    <span className="px-2 py-0.5 rounded-full ios-glass-pill text-[10px] font-medium">
                      {COPY[language].profile.ownerBadge}
                    </span>
                  )}
                  {pairBlocked && (
                    <span className="px-2 py-0.5 rounded-full bg-light-error-container/80 dark:bg-dark-error-container/80 text-light-on-error-container dark:text-dark-on-error-container text-[10px] font-medium">
                      {t.blockedBadge}
                    </span>
                  )}
                </div>
                {user.username && (
                  <span className="text-label-md archive-secondary truncate max-w-full">
                    {user.username}
                  </span>
                )}
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-[12px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-3.5 py-2 text-label-sm">
                {errorMsg}
              </div>
            )}

            {!isMe && confirmingBlock ? (
              <div className="rounded-[20px] ios-glass-card border border-light-error/30 p-3.5 flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-title-md text-light-error dark:text-dark-error">
                    {t.blockConfirmTitle}
                  </span>
                  <p className="text-label-md archive-secondary leading-relaxed">
                    {t.blockConfirmDesc}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmingBlock(false)}
                    className="px-4 py-1.5 rounded-full ios-glass-pill text-label-md cursor-pointer"
                  >
                    {t.cancelBtn}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleConfirmBlock}
                    className="px-4 py-1.5 rounded-full bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-label-md cursor-pointer disabled:opacity-60"
                  >
                    {t.blockUserBtn}
                  </button>
                </div>
              </div>
            ) : (
              !isMe && (
                <div className="flex flex-col gap-2">
                  {onStartDm && !pairBlocked && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await onStartDm(user);
                          onClose();
                        } catch (err) {
                          setErrorMsg(
                            err instanceof Error ? err.message : 'Unable to start direct chat.'
                          );
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="w-full py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer inline-flex items-center justify-center gap-2 ios-pressable disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        chat_bubble_outline
                      </span>
                      <span>{t.startDmBtn}</span>
                    </button>
                  )}

                  {blockedByMe ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleUnblock}
                      className="w-full py-2.5 rounded-full ios-glass-pill text-label-lg cursor-pointer inline-flex items-center justify-center gap-2 ios-pressable disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        lock_open
                      </span>
                      <span>{t.unblockUserBtn}</span>
                    </button>
                  ) : (
                    !blockedMe && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmingBlock(true)}
                        className="w-full py-2.5 rounded-full text-label-lg text-light-error dark:text-dark-error hover:bg-light-error-container/25 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          block
                        </span>
                        <span>{t.blockUserBtn}</span>
                      </button>
                    )
                  )}
                </div>
              )
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
