import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { COPY } from '../../data/i18n';
import { IMAGES } from '../../data/initialData';
import { getPageTransition, getSpringTransition } from '../../motionConfig';
import { ChatMessage, Conversation } from '../../types';
import { ArchiveImage } from '../ArchiveImage';
import { IosNavIconButton } from '../IosNavIcons';

interface ShareMessageModalProps {
  open: boolean;
  sourceMsg: ChatMessage | null;
  sourceIsGroup: boolean;
  onClose: () => void;
  onShared: (targetConvTitle: string) => void;
}

export const ShareMessageModal: React.FC<ShareMessageModalProps> = ({
  open,
  sourceMsg,
  sourceIsGroup,
  onClose,
  onShared,
}) => {
  const {
    language,
    activeAppearance,
    conversations,
    currentParticipantSummary,
    chatUsersDirectory,
    isPairBlocked,
    forwardChatMessage,
  } = useApp();

  const t = COPY[language].messages;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const myUid = currentParticipantSummary?.uid || '';
  const [search, setSearch] = useState('');
  const [sendingConvId, setSendingConvId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSearch('');
      setSendingConvId(null);
      setErrorMsg(null);
    }
  }, [open]);

  const enrichedConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations
      .map((conv) => {
        if (conv.type === 'group') {
          return {
            conv,
            title: conv.title || t.groupBadge,
            avatarUrl: conv.photoUrl || '',
            isGroup: true,
            blocked: false,
          };
        }
        const otherUid = conv.memberUids.find((id) => id !== myUid) || myUid;
        const match = chatUsersDirectory.find((u) => u.uid === otherUid);
        return {
          conv,
          title: match?.displayName || 'Direct Chat',
          avatarUrl: match?.avatarUrl || IMAGES.profilePortrait,
          isGroup: false,
          blocked: otherUid ? isPairBlocked(otherUid) : false,
        };
      })
      .filter((item) => {
        if (!q) return true;
        return item.title.toLowerCase().includes(q);
      });
  }, [conversations, search, myUid, chatUsersDirectory, t.groupBadge, isPairBlocked]);

  const handleForwardTo = async (target: { conv: Conversation; title: string; blocked: boolean }) => {
    if (!sourceMsg || sourceMsg.isDeleted || target.blocked || sendingConvId) return;
    setSendingConvId(target.conv.id);
    setErrorMsg(null);
    try {
      await forwardChatMessage(sourceMsg, sourceIsGroup, target.conv);
      onShared(target.title);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.shareErrorToast);
    } finally {
      setSendingConvId(null);
    }
  };

  return (
    <AnimatePresence>
      {open && sourceMsg && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t.shareModalTitle}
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
            className="rounded-[28px] ios-glass-modal p-5 w-full max-w-md max-h-[86vh] flex flex-col gap-3.5 text-light-on-surface dark:text-dark-on-surface"
          >
            <header className="flex items-center justify-between">
              <h2 className="text-title-lg">{t.shareModalTitle}</h2>
              <IosNavIconButton onClick={onClose} ariaLabel={t.closeBtn}>
                <span className="material-symbols-outlined text-[20px] opacity-75" aria-hidden="true">
                  close
                </span>
              </IosNavIconButton>
            </header>

            {/* Message Preview */}
            <div className="rounded-[18px] ios-glass-card p-3 flex items-center gap-3">
              {sourceMsg.type === 'image' && sourceMsg.imageUrl && (
                <img
                  src={sourceMsg.imageUrl}
                  alt={t.photoPreview}
                  className="w-12 h-12 rounded-[10px] object-cover shrink-0"
                />
              )}
              <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                <span className="text-[10px] uppercase tracking-wider archive-secondary opacity-70">
                  {t.sharePreviewLabel}
                </span>
                <p className="text-body-md truncate">
                  {sourceMsg.text || (sourceMsg.type === 'image' ? t.photoPreview : '')}
                </p>
              </div>
            </div>

            <div className="relative">
              <span
                className="material-symbols-outlined text-[18px] opacity-55 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.shareSearchPlaceholder}
                className="w-full ps-10 pe-3.5 py-2.5 rounded-[14px] ios-glass-input text-body-md"
              />
            </div>

            {errorMsg && (
              <div className="rounded-[12px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-3.5 py-2 text-label-sm">
                {errorMsg}
              </div>
            )}

            <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 pe-0.5 max-h-[44vh]">
              {enrichedConversations.length === 0 ? (
                <div className="py-8 text-center text-body-md archive-secondary opacity-75">
                  {t.noEligibleChats}
                </div>
              ) : (
                enrichedConversations.map((item) => {
                  const isBusy = sendingConvId === item.conv.id;
                  return (
                    <button
                      key={item.conv.id}
                      type="button"
                      disabled={item.blocked || Boolean(sendingConvId)}
                      onClick={() => handleForwardTo(item)}
                      className="w-full text-start p-2.5 rounded-[16px] ios-glass-pill hover:bg-white/40 dark:hover:bg-white/10 transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full overflow-hidden border border-white/40 shrink-0 ios-glass-card flex items-center justify-center">
                          {item.avatarUrl ? (
                            <ArchiveImage src={item.avatarUrl} alt={item.title} />
                          ) : (
                            <span className="material-symbols-outlined text-[19px] opacity-70" aria-hidden="true">
                              groups
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-title-md truncate">{item.title}</span>
                            {item.isGroup && (
                              <span className="px-2 py-0.5 rounded-full ios-glass-card text-[10px] shrink-0">
                                {t.groupBadge}
                              </span>
                            )}
                          </div>
                          {item.blocked && (
                            <span className="text-[11px] text-light-error dark:text-dark-error">
                              {t.shareBlockedLabel}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-light-primary/90 dark:bg-dark-primary/90 text-light-on-primary dark:text-dark-on-primary text-label-sm shrink-0">
                        {isBusy ? t.shareSendingBtn : t.shareSendBtn}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
