import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { COPY } from '../../data/i18n';
import { IMAGES } from '../../data/initialData';
import { getPageTransition, getSpringTransition } from '../../motionConfig';
import { ChatParticipantSummary } from '../../types';
import { ArchiveImage } from '../ArchiveImage';
import { IosForwardChevron, IosNavIconButton } from '../IosNavIcons';
import { ChatUserProfileModal } from './ChatUserProfileModal';

interface NewChatModalProps {
  open: boolean;
  onClose: () => void;
  onStarted: (convId: string) => void;
}

export const NewChatModal: React.FC<NewChatModalProps> = ({ open, onClose, onStarted }) => {
  const {
    language,
    activeAppearance,
    chatUsersDirectory,
    currentParticipantSummary,
    isPairBlocked,
    startDirectChat,
  } = useApp();

  const t = COPY[language].messages;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const [queryText, setQueryText] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inspectUser, setInspectUser] = useState<ChatParticipantSummary | null>(null);

  const candidates = useMemo(() => {
    const myUid = currentParticipantSummary?.uid;
    const q = queryText.trim().toLowerCase();
    return chatUsersDirectory.filter((u) => {
      if (u.uid === myUid) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q)
      );
    });
  }, [chatUsersDirectory, currentParticipantSummary?.uid, queryText]);

  const handleSelect = async (user: ChatParticipantSummary) => {
    setBusyUid(user.uid);
    setErrorMsg(null);
    try {
      const convId = await startDirectChat(user);
      setQueryText('');
      onStarted(convId);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start conversation.');
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t.newChatTitle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={fade}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={spring}
            onClick={(e) => e.stopPropagation()}
            className="rounded-[28px] ios-glass-modal p-5 w-full max-w-md max-h-[84vh] flex flex-col gap-3.5 text-light-on-surface dark:text-dark-on-surface"
          >
            <header className="flex items-center justify-between">
              <h2 className="text-title-lg">{t.newChatTitle}</h2>
              <IosNavIconButton onClick={onClose} ariaLabel="Close">
                <span className="material-symbols-outlined text-[20px] opacity-75" aria-hidden="true">
                  close
                </span>
              </IosNavIconButton>
            </header>

            <div className="relative">
              <span
                className="material-symbols-outlined text-[18px] opacity-55 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder={t.userSearchPlaceholder}
                autoFocus
                className="w-full ps-10 pe-3.5 py-2.5 rounded-[14px] ios-glass-input text-body-md"
              />
            </div>

            {errorMsg && (
              <div className="rounded-[12px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-3.5 py-2 text-label-sm">
                {errorMsg}
              </div>
            )}

            <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 pe-0.5 max-h-[50vh]">
              {candidates.length === 0 ? (
                <div className="py-10 text-center text-body-md archive-secondary opacity-75">
                  {t.noMatchingUsers}
                </div>
              ) : (
                candidates.map((u) => {
                  const blocked = isPairBlocked(u.uid);
                  return (
                    <div
                      key={u.uid}
                      className="w-full p-2 rounded-[16px] ios-glass-pill hover:bg-white/40 dark:hover:bg-white/10 transition-colors flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        disabled={busyUid === u.uid || blocked}
                        onClick={() => handleSelect(u)}
                        className="flex-1 min-w-0 text-start flex items-center gap-3 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
                      >
                        <div className="w-10 h-10 rounded-full overflow-hidden border border-white/40 shrink-0">
                          <ArchiveImage
                            src={u.avatarUrl || IMAGES.profilePortrait}
                            alt={u.displayName}
                          />
                        </div>
                        <div className="flex flex-col min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-title-md truncate">{u.displayName}</span>
                            {u.isOwner && (
                              <span className="px-2 py-0.5 rounded-full ios-glass-card text-[10px] font-medium shrink-0">
                                {COPY[language].profile.ownerBadge}
                              </span>
                            )}
                            {blocked && (
                              <span className="px-2 py-0.5 rounded-full bg-light-error-container/80 dark:bg-dark-error-container/80 text-light-on-error-container dark:text-dark-on-error-container text-[10px] shrink-0">
                                {t.blockedBadge}
                              </span>
                            )}
                          </div>
                          <span className="text-label-sm archive-secondary truncate">
                            {u.username}
                          </span>
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <IosNavIconButton
                          onClick={() => setInspectUser(u)}
                          ariaLabel={t.viewProfileBtn}
                          className="opacity-70 hover:opacity-100"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            person_outline
                          </span>
                        </IosNavIconButton>
                        {!blocked && (
                          <button
                            type="button"
                            disabled={busyUid === u.uid}
                            onClick={() => handleSelect(u)}
                            aria-label={t.startDmBtn}
                            className="p-1.5 cursor-pointer"
                          >
                            <IosForwardChevron size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>

          <ChatUserProfileModal
            open={Boolean(inspectUser)}
            user={inspectUser}
            onClose={() => setInspectUser(null)}
            onStartDm={async (u) => {
              await handleSelect(u);
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
