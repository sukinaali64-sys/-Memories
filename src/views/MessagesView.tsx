import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { IMAGES } from '../data/initialData';
import { getPageTransition, getSpringTransition } from '../motionConfig';
import {
  isConversationHiddenForUser,
  isConversationUnreadForUser,
} from '../services/chatFirestore';
import { ChatParticipantSummary, Conversation } from '../types';
import { ArchiveImage } from '../components/ArchiveImage';
import { IosBackButton, IosNavIconButton } from '../components/IosNavIcons';
import { ChatThread } from '../components/chat/ChatThread';
import { ChatUserProfileModal } from '../components/chat/ChatUserProfileModal';
import { CreateGroupModal } from '../components/chat/CreateGroupModal';
import { NewChatModal } from '../components/chat/NewChatModal';

function formatListTime(ms: number, lang: 'en' | 'ar'): string {
  try {
    return new Date(ms).toLocaleTimeString(lang === 'ar' ? 'ar-SA' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const MessagesView: React.FC = () => {
  const {
    language,
    activeAppearance,
    isOwnerAuthed,
    isUserAuthed,
    isUserBanned,
    currentParticipantSummary,
    conversations,
    chatStates,
    chatUsersDirectory,
    activeConversationId,
    setActiveConversationId,
    hideConversationForMe,
    isPairBlocked,
    navigate,
  } = useApp();

  const t = COPY[language].messages;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const [searchText, setSearchText] = useState('');
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [actionConv, setActionConv] = useState<Conversation | null>(null);
  const [confirmDeleteMode, setConfirmDeleteMode] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [inspectUser, setInspectUser] = useState<ChatParticipantSummary | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressRowClickRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3200);
  };

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const myUid = currentParticipantSummary?.uid || '';

  const getConversationMeta = (conv: Conversation) => {
    if (conv.type === 'group') {
      return {
        title: conv.title || t.groupBadge,
        avatarUrl: conv.photoUrl || '',
        isGroup: true,
        partner: null as ChatParticipantSummary | null,
      };
    }
    const otherUid = conv.memberUids.find((id) => id !== myUid) || myUid;
    const match = chatUsersDirectory.find((u) => u.uid === otherUid);
    const partner: ChatParticipantSummary = match || {
      uid: otherUid,
      displayName: 'Direct Chat',
      username: '',
      avatarUrl: IMAGES.profilePortrait,
    };
    return {
      title: partner.displayName || 'Direct Chat',
      avatarUrl: partner.avatarUrl || IMAGES.profilePortrait,
      isGroup: false,
      partner,
    };
  };

  const visibleConversations = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return conversations.filter((conv) => {
      if (isConversationHiddenForUser(conv, chatStates[conv.id])) return false;
      if (!q) return true;
      const meta = getConversationMeta(conv);
      return (
        meta.title.toLowerCase().includes(q) ||
        conv.lastMessageText.toLowerCase().includes(q)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversations, chatStates, searchText, chatUsersDirectory, myUid]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  // If suspended
  if (isUserBanned) {
    return (
      <div className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto px-4 pt-6 pb-28 gap-4">
        <header className="flex items-center gap-2">
          <IosBackButton onClick={() => navigate('home')} ariaLabel="Back" />
          <h1 className="text-title-lg">{t.title}</h1>
        </header>
        <div className="rounded-[24px] ios-glass-card p-6 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-[34px] text-light-error dark:text-dark-error" aria-hidden="true">
            block
          </span>
          <h2 className="text-title-md">{t.bannedTitle}</h2>
          <p className="text-body-md archive-secondary max-w-sm">{t.bannedDesc}</p>
        </div>
      </div>
    );
  }

  // If guest
  if (!isOwnerAuthed && !isUserAuthed) {
    return (
      <div className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto px-4 pt-6 pb-28 gap-5">
        <header className="flex items-center justify-between">
          <h1 className="text-headline-sm text-light-on-surface dark:text-dark-on-surface">
            {t.title}
          </h1>
        </header>
        <div className="rounded-[26px] ios-glass-card p-7 text-center flex flex-col items-center gap-4 my-auto">
          <div className="w-16 h-16 rounded-full ios-glass-pill flex items-center justify-center">
            <span className="material-symbols-outlined text-[30px] opacity-80" aria-hidden="true">
              forum
            </span>
          </div>
          <h2 className="text-title-lg">{t.signInTitle}</h2>
          <p className="text-body-md archive-secondary max-w-sm">{t.signInDesc}</p>
          <button
            type="button"
            onClick={() => navigate('owner-login')}
            className="px-6 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer ios-pressable"
          >
            {COPY[language].auth.continueGoogle}
          </button>
        </div>
      </div>
    );
  }

  // Active Chat Thread View (takes full viewport without bottom nav)
  if (activeConv) {
    return (
      <ChatThread
        conv={activeConv}
        chatState={chatStates[activeConv.id]}
        onBack={() => setActiveConversationId(null)}
      />
    );
  }

  const cancelRowLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerStartRef.current = null;
  };

  const openConvSheet = (conv: Conversation, skipToDelete = false) => {
    setActionError(null);
    setConfirmDeleteMode(skipToDelete);
    setActionConv(conv);
  };

  const handleRowPointerDown = (e: React.PointerEvent, conv: Conversation) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    cancelRowLongPress();
    suppressRowClickRef.current = false;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      suppressRowClickRef.current = true;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(12);
        } catch {
          // ignore
        }
      }
      openConvSheet(conv, false);
    }, 420);
  };

  const handleRowPointerMove = (e: React.PointerEvent) => {
    if (!pointerStartRef.current || !longPressTimerRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    if (Math.hypot(dx, dy) > 10) {
      cancelRowLongPress();
    }
  };

  const handleConfirmDeleteForMe = async () => {
    if (!actionConv) return;
    setDeleting(true);
    setActionError(null);
    try {
      await hideConversationForMe(actionConv.id);
      setActionConv(null);
      setConfirmDeleteMode(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete conversation.');
    } finally {
      setDeleting(false);
    }
  };

  const actionConvMeta = actionConv ? getConversationMeta(actionConv) : null;

  return (
    <div className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto relative">
      {/* iOS Glass Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 ios-glass-header">
        <h1 className="text-title-lg text-light-on-surface dark:text-dark-on-surface">{t.title}</h1>
        <div className="flex items-center gap-1">
          <IosNavIconButton onClick={() => navigate('media-manager')} ariaLabel={t.mediaBtn}>
            <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
              photo_library
            </span>
          </IosNavIconButton>
          <IosNavIconButton onClick={() => setNewGroupOpen(true)} ariaLabel={t.newGroupBtn}>
            <span className="material-symbols-outlined text-[21px] opacity-80" aria-hidden="true">
              group_add
            </span>
          </IosNavIconButton>
          <IosNavIconButton onClick={() => setNewChatOpen(true)} ariaLabel={t.newChatBtn}>
            <span className="material-symbols-outlined text-[21px] opacity-85" aria-hidden="true">
              edit_square
            </span>
          </IosNavIconButton>
        </div>
      </header>

      <main className="flex-1 px-4 pt-4 pb-32 flex flex-col gap-4">
        {toastMsg && (
          <div
            role="status"
            className="self-center rounded-full ios-glass-modal bg-light-primary/90 dark:bg-dark-primary/90 text-light-on-primary dark:text-dark-on-primary px-4 py-1.5 text-label-sm flex items-center gap-1.5 shadow-sm"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              check_circle
            </span>
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Quick Search & Action Pills */}
        <div className="flex flex-col gap-2.5">
          <div className="relative">
            <span
              className="material-symbols-outlined text-[18px] opacity-55 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full ps-10 pe-3.5 py-2.5 rounded-[16px] ios-glass-input text-body-md"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setNewChatOpen(true)}
              className="px-3.5 py-1.5 rounded-full ios-glass-pill text-label-md inline-flex items-center gap-1.5 cursor-pointer ios-pressable"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                chat_add_on
              </span>
              <span>{t.newChatBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => setNewGroupOpen(true)}
              className="px-3.5 py-1.5 rounded-full ios-glass-pill text-label-md inline-flex items-center gap-1.5 cursor-pointer ios-pressable"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                groups
              </span>
              <span>{t.newGroupBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('media-manager')}
              className="px-3.5 py-1.5 rounded-full ios-glass-pill text-label-md inline-flex items-center gap-1.5 cursor-pointer ios-pressable"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                perm_media
              </span>
              <span>{t.mediaBtn}</span>
            </button>
          </div>
        </div>

        {/* Conversations List */}
        {visibleConversations.length === 0 ? (
          <div className="rounded-[24px] ios-glass-card p-8 text-center flex flex-col items-center gap-3 mt-4">
            <span className="material-symbols-outlined text-[34px] opacity-60" aria-hidden="true">
              forum
            </span>
            <h2 className="text-title-md">{t.emptyTitle}</h2>
            <p className="text-body-md archive-secondary max-w-xs">{t.emptyDesc}</p>
          </div>
        ) : (
          <div className="rounded-[24px] ios-glass-card divide-y divide-white/25 dark:divide-white/10 overflow-hidden">
            {visibleConversations.map((conv) => {
              const meta = getConversationMeta(conv);
              const state = chatStates[conv.id];
              const unread = isConversationUnreadForUser(conv, myUid, state);
              const clearedBefore = state?.clearedBeforeMs || 0;
              const isBlockedDm = Boolean(!meta.isGroup && meta.partner && isPairBlocked(meta.partner.uid));
              const previewText =
                conv.lastMessageAtMs <= clearedBefore || conv.lastMessageType === 'none'
                  ? t.noMessagesYet
                  : conv.lastMessageType === 'image' && !conv.lastMessageText
                  ? t.photoPreview
                  : conv.lastMessageText;

              return (
                <div
                  key={conv.id}
                  onPointerDown={(e) => handleRowPointerDown(e, conv)}
                  onPointerMove={handleRowPointerMove}
                  onPointerUp={cancelRowLongPress}
                  onPointerCancel={cancelRowLongPress}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    openConvSheet(conv, false);
                  }}
                  className="select-none flex items-center gap-2.5 p-3 hover:bg-white/25 dark:hover:bg-white/5 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (suppressRowClickRef.current) {
                        suppressRowClickRef.current = false;
                        return;
                      }
                      setActiveConversationId(conv.id);
                    }}
                    className="flex-1 flex items-center gap-3 min-w-0 text-start cursor-pointer"
                  >
                    <div className="relative w-12 h-12 rounded-full overflow-hidden border border-white/45 dark:border-white/15 ios-glass-card flex items-center justify-center shrink-0">
                      {meta.avatarUrl ? (
                        <ArchiveImage src={meta.avatarUrl} alt={meta.title} />
                      ) : (
                        <span className="material-symbols-outlined text-[22px] opacity-70" aria-hidden="true">
                          groups
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="archive-heading text-title-md font-medium truncate">
                            {meta.title}
                          </span>
                          {meta.isGroup && (
                            <span className="px-2 py-0.5 rounded-full ios-glass-pill text-[10px] shrink-0">
                              {t.groupBadge}
                            </span>
                          )}
                          {isBlockedDm && (
                            <span className="px-2 py-0.5 rounded-full bg-light-error-container/80 dark:bg-dark-error-container/80 text-light-on-error-container dark:text-dark-on-error-container text-[10px] shrink-0">
                              {t.blockedBadge}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] archive-secondary tabular-nums shrink-0 opacity-75">
                          {formatListTime(conv.lastMessageAtMs, language)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-body-md truncate ${
                            unread
                              ? 'font-medium text-light-on-surface dark:text-dark-on-surface'
                              : 'archive-secondary opacity-85'
                          }`}
                        >
                          {previewText}
                        </span>
                        {unread && (
                          <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-semibold flex items-center justify-center shrink-0">
                            1
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <IosNavIconButton
                    onClick={() => openConvSheet(conv, true)}
                    ariaLabel={t.deleteForMe}
                    className="opacity-60 hover:opacity-100 text-light-error dark:text-dark-error shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      delete_outline
                    </span>
                  </IosNavIconButton>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modals */}
      <NewChatModal
        open={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        onStarted={(convId) => setActiveConversationId(convId)}
      />

      <CreateGroupModal
        open={newGroupOpen}
        onClose={() => setNewGroupOpen(false)}
        onCreated={(convId) => setActiveConversationId(convId)}
      />

      {/* Long-Press / Right-Click Conversation Actions & Delete Confirmation Sheet */}
      <AnimatePresence>
        {actionConv && actionConvMeta && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={confirmDeleteMode ? t.deleteConfirmTitle : t.convActionsTitle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => {
              setActionConv(null);
              setConfirmDeleteMode(false);
            }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
              className="rounded-[26px] ios-glass-modal p-5 w-full max-w-sm flex flex-col gap-3.5 text-light-on-surface dark:text-dark-on-surface"
            >
              {/* Conversation Header */}
              <div className="flex items-center gap-3 pb-2 border-b border-white/20 dark:border-white/10">
                <div className="w-11 h-11 rounded-full overflow-hidden border border-white/40 ios-glass-card flex items-center justify-center shrink-0">
                  {actionConvMeta.avatarUrl ? (
                    <ArchiveImage src={actionConvMeta.avatarUrl} alt={actionConvMeta.title} />
                  ) : (
                    <span className="material-symbols-outlined text-[20px] opacity-70" aria-hidden="true">
                      groups
                    </span>
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-title-md font-medium truncate">
                    {actionConvMeta.title}
                  </span>
                  <span className="text-[11px] archive-secondary opacity-75">
                    {actionConvMeta.isGroup ? t.groupBadge : t.dmBadge}
                  </span>
                </div>
              </div>

              {!confirmDeleteMode ? (
                <div className="flex flex-col gap-2">
                  {!actionConvMeta.isGroup && actionConvMeta.partner && (
                    <button
                      type="button"
                      onClick={() => {
                        const p = actionConvMeta.partner!;
                        setActionConv(null);
                        setInspectUser(p);
                      }}
                      className="w-full px-4 py-2.5 rounded-[16px] ios-glass-pill text-start text-body-md flex items-center justify-between cursor-pointer"
                    >
                      <span>{t.viewProfileBtn}</span>
                      <span className="material-symbols-outlined text-[18px] opacity-75" aria-hidden="true">
                        person_outline
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setConfirmDeleteMode(true)}
                    className="w-full px-4 py-2.5 rounded-[16px] ios-glass-pill text-start text-body-md text-light-error dark:text-dark-error flex items-center justify-between cursor-pointer"
                  >
                    <span>{t.deleteForMe}</span>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      delete_outline
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActionConv(null)}
                    className="w-full py-2 rounded-full text-label-md archive-secondary cursor-pointer mt-1"
                  >
                    {t.cancelBtn}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <h2 className="text-title-md">{t.deleteConfirmTitle}</h2>
                  <p className="text-body-md archive-secondary leading-relaxed">
                    {actionConv.type === 'group' ? t.deleteGroupChatForMeDesc : t.deleteConfirmDesc}
                  </p>
                  {actionError && (
                    <p className="text-label-sm text-light-error dark:text-dark-error">
                      {actionError}
                    </p>
                  )}
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => {
                        setActionConv(null);
                        setConfirmDeleteMode(false);
                      }}
                      className="px-4 py-2 rounded-full ios-glass-pill text-label-md cursor-pointer"
                    >
                      {t.cancelBtn}
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleConfirmDeleteForMe}
                      className="px-4 py-2 rounded-full bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-label-md cursor-pointer disabled:opacity-60"
                    >
                      {t.confirmBtn}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ChatUserProfileModal
        open={Boolean(inspectUser)}
        user={inspectUser}
        onClose={() => setInspectUser(null)}
        onStatusToast={showToast}
      />
    </div>
  );
};
