import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { COPY } from '../../data/i18n';
import { IMAGES } from '../../data/initialData';
import { getPageTransition, getSpringTransition } from '../../motionConfig';
import {
  setConversationTyping,
  subscribeConversationMembers,
  subscribeConversationMessages,
  subscribeConversationTyping,
} from '../../services/chatFirestore';
import {
  CHAT_REACTION_EMOJIS,
  ChatMessage,
  ChatParticipantSummary,
  ChatReactionEmoji,
  ChatTypingState,
  Conversation,
  ConversationMember,
  MessageReplyRef,
  UserChatState,
} from '../../types';
import { validateImageUploadStrict } from '../../utils/fileValidation';
import { ArchiveImage } from '../ArchiveImage';
import { IosBackButton, IosNavIconButton } from '../IosNavIcons';
import { ChatUserProfileModal } from './ChatUserProfileModal';
import { GroupManageModal } from './GroupManageModal';
import { ShareMessageModal } from './ShareMessageModal';
import { WallpaperModal } from './WallpaperModal';

interface ChatThreadProps {
  conv: Conversation;
  chatState?: UserChatState;
  onBack: () => void;
}

interface PendingOutgoingMessage {
  localId: string;
  text: string;
  previewUrl: string;
  file: File | null;
  replyTo?: MessageReplyRef;
  status: 'sending' | 'failed';
  errorMsg?: string;
  createdAtMs: number;
}

function makeClientMessageId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatClock(ms: number, lang: 'en' | 'ar'): string {
  try {
    return new Date(ms).toLocaleTimeString(lang === 'ar' ? 'ar-SA' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const ChatThread: React.FC<ChatThreadProps> = ({ conv, chatState, onBack }) => {
  const {
    language,
    activeAppearance,
    isOwnerAuthed,
    sitePolicy,
    currentParticipantSummary,
    chatUsersDirectory,
    sendMessageToConversation,
    reactToChatMessage,
    deleteChatMessageForMe,
    deleteChatMessageForEveryone,
    markChatAsRead,
    isUserBlockedByMe,
    isPairBlocked,
    unblockUser,
    navigate,
  } = useApp();

  const t = COPY[language].messages;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const myUid = currentParticipantSummary?.uid || '';
  const isGroupAdmin =
    conv.type === 'group' && (conv.createdBy === myUid || conv.adminUids.includes(myUid));

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [members, setMembers] = useState<ConversationMember[]>([]);
  const [typingList, setTypingList] = useState<ChatTypingState[]>([]);

  const [draftText, setDraftText] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [attachedPreviewUrl, setAttachedPreviewUrl] = useState('');
  const [replyTarget, setReplyTarget] = useState<MessageReplyRef | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [pendingQueue, setPendingQueue] = useState<PendingOutgoingMessage[]>([]);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [profileModalUser, setProfileModalUser] = useState<ChatParticipantSummary | null>(null);
  const [shareSourceMsg, setShareSourceMsg] = useState<ChatMessage | null>(null);
  const [focusedMessage, setFocusedMessage] = useState<ChatMessage | null>(null);
  const [deleteStepOpen, setDeleteStepOpen] = useState(false);
  const [menuActionBusy, setMenuActionBusy] = useState(false);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const composerInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const isTypingRef = useRef(false);
  const attachedBlobRef = useRef('');
  const toastTimerRef = useRef<number | null>(null);

  // Long-press gesture refs
  const longPressTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressNextClickRef = useRef(false);
  const pushedOverlayHistoryRef = useRef(false);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setStatusToast(null), 3200);
  };

  useEffect(() => {
    return () => {
      if (attachedBlobRef.current) {
        URL.revokeObjectURL(attachedBlobRef.current);
      }
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  // Subscriptions scoped cleanly to this conversation
  useEffect(() => {
    if (!conv.id) return;
    const unsubMsgs = subscribeConversationMessages(conv.id, (list) => {
      setMessages(list);
    });
    const unsubMembers = subscribeConversationMembers(conv.id, (list) => {
      setMembers(list);
    });
    const unsubTyping = subscribeConversationTyping(conv.id, (list) => {
      setTypingList(list);
    });
    return () => {
      unsubMsgs();
      unsubMembers();
      unsubTyping();
    };
  }, [conv.id]);

  // Keep focused message synced if reactions or tombstone update live
  useEffect(() => {
    if (!focusedMessage) return;
    const updated = messages.find((m) => m.id === focusedMessage.id);
    if (updated) {
      setFocusedMessage(updated);
    }
  }, [messages, focusedMessage]);

  // Clear typing status on unmount / conversation switch
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
      }
      if (isTypingRef.current && myUid && currentParticipantSummary) {
        isTypingRef.current = false;
        setConversationTyping(conv.id, myUid, currentParticipantSummary.displayName, false);
      }
    };
  }, [conv.id, myUid, currentParticipantSummary]);

  // Visible messages after this user's clearedBeforeMs timestamp & hiddenMessageIds
  const visibleMessages = useMemo(() => {
    const clearedBefore = chatState?.clearedBeforeMs || 0;
    const hiddenIds = new Set(chatState?.hiddenMessageIds || []);
    return messages.filter((m) => m.createdAtMs > clearedBefore && !hiddenIds.has(m.id));
  }, [messages, chatState?.clearedBeforeMs, chatState?.hiddenMessageIds]);

  // Reconcile optimistic items cleanly as soon as server snapshot arrives
  const activePendingQueue = useMemo(() => {
    const serverIds = new Set(messages.map((m) => m.id));
    return pendingQueue.filter((item) => !serverIds.has(item.localId));
  }, [pendingQueue, messages]);

  const myMember = useMemo(
    () => members.find((m) => m.uid === myUid),
    [members, myUid]
  );

  // Other participants' highest read watermark (for Read receipt)
  const otherMembersMaxReadMs = useMemo(() => {
    let maxMs = 0;
    members.forEach((m) => {
      if (m.uid !== myUid && typeof m.lastReadAtMs === 'number' && m.lastReadAtMs > maxMs) {
        maxMs = m.lastReadAtMs;
      }
    });
    return maxMs;
  }, [members, myUid]);

  // Mark conversation read whenever messages update
  useEffect(() => {
    if (!myUid) return;
    const latestMs = visibleMessages[visibleMessages.length - 1]?.createdAtMs || conv.lastMessageAtMs;
    if (
      latestMs > (chatState?.lastReadMs || 0) ||
      (myMember && latestMs > (myMember.lastReadAtMs || 0))
    ) {
      markChatAsRead(conv.id, latestMs, myMember?.lastReadAtMs);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleMessages.length, conv.id, conv.lastMessageAtMs, myUid, myMember?.lastReadAtMs]);

  // Smooth auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleMessages.length, activePendingQueue.length]);

  // Resolve header display metadata (DM other participant or Group info)
  const dmPartner = useMemo<ChatParticipantSummary | null>(() => {
    if (conv.type !== 'dm') return null;
    const otherUid = conv.memberUids.find((id) => id !== myUid) || myUid;
    const fromDir = chatUsersDirectory.find((u) => u.uid === otherUid);
    const fromMembers = members.find((m) => m.uid === otherUid);
    if (fromDir) {
      return {
        ...fromDir,
        displayName: fromMembers?.displayName || fromDir.displayName,
        avatarUrl: fromMembers?.avatarUrl || fromDir.avatarUrl,
      };
    }
    if (fromMembers) {
      return {
        uid: fromMembers.uid,
        displayName: fromMembers.displayName,
        username: fromMembers.username,
        avatarUrl: fromMembers.avatarUrl,
      };
    }
    return {
      uid: otherUid,
      displayName: 'Member',
      username: '@member',
      avatarUrl: '',
    };
  }, [conv, myUid, members, chatUsersDirectory]);

  const dmBlocked = Boolean(conv.type === 'dm' && dmPartner && isPairBlocked(dmPartner.uid));
  const dmBlockedByMe = Boolean(conv.type === 'dm' && dmPartner && isUserBlockedByMe(dmPartner.uid));

  const activeTypers = useMemo(() => {
    if (dmBlocked) return [];
    const now = Date.now();
    return typingList.filter(
      (item) => item.uid !== myUid && item.isTyping && now - item.updatedAtMs < 10000
    );
  }, [typingList, myUid, dmBlocked]);

  // Mobile Back button & Escape key handling for floating message overlay
  const closeOverlay = () => {
    setFocusedMessage(null);
    setDeleteStepOpen(false);
    setMenuActionBusy(false);
    if (pushedOverlayHistoryRef.current) {
      pushedOverlayHistoryRef.current = false;
      window.history.back();
    }
  };

  const openMessageOverlay = (msg: ChatMessage) => {
    setDeleteStepOpen(false);
    setMenuActionBusy(false);
    setFocusedMessage(msg);
    if (!pushedOverlayHistoryRef.current) {
      try {
        window.history.pushState({ chatOverlay: msg.id }, '');
        pushedOverlayHistoryRef.current = true;
      } catch {
        // ignore history error in restricted sandboxes
      }
    }
  };

  useEffect(() => {
    const onPopState = () => {
      if (pushedOverlayHistoryRef.current) {
        pushedOverlayHistoryRef.current = false;
        setFocusedMessage(null);
        setDeleteStepOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && focusedMessage) {
        closeOverlay();
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedMessage]);

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerStartRef.current = null;
  };

  const handleMessagePointerDown = (e: React.PointerEvent, msg: ChatMessage) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    cancelLongPress();
    suppressNextClickRef.current = false;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      suppressNextClickRef.current = true;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(12);
        } catch {
          // ignore
        }
      }
      openMessageOverlay(msg);
    }, 400);
  };

  const handleMessagePointerMove = (e: React.PointerEvent) => {
    if (!pointerStartRef.current || !longPressTimerRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    if (Math.hypot(dx, dy) > 10) {
      cancelLongPress();
    }
  };

  const handleTypingChange = (val: string) => {
    setDraftText(val);
    if (!myUid || !currentParticipantSummary || dmBlocked) return;

    if (!isTypingRef.current && val.trim().length > 0) {
      isTypingRef.current = true;
      setConversationTyping(conv.id, myUid, currentParticipantSummary.displayName, true);
    }

    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
    }

    if (val.trim().length === 0) {
      isTypingRef.current = false;
      setConversationTyping(conv.id, myUid, currentParticipantSummary.displayName, false);
      return;
    }

    typingTimeoutRef.current = window.setTimeout(() => {
      isTypingRef.current = false;
      setConversationTyping(conv.id, myUid, currentParticipantSummary.displayName, false);
    }, 3500);
  };

  const clearAttachment = () => {
    if (attachedBlobRef.current) {
      URL.revokeObjectURL(attachedBlobRef.current);
      attachedBlobRef.current = '';
    }
    setAttachedFile(null);
    setAttachedPreviewUrl('');
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || dmBlocked) return;

    const maxBytes = (isOwnerAuthed ? 15 : sitePolicy.maxUploadSizeMb) * 1024 * 1024;
    const check = await validateImageUploadStrict(file, maxBytes, { language });
    if (!check.ok) {
      setValidationError(check.message);
      return;
    }

    if (attachedBlobRef.current) URL.revokeObjectURL(attachedBlobRef.current);
    const nextBlob = URL.createObjectURL(file);
    attachedBlobRef.current = nextBlob;
    setAttachedFile(file);
    setAttachedPreviewUrl(nextBlob);
    setValidationError(null);
  };

  const dispatchSend = async (
    textToSend: string,
    fileToSend: File | null,
    replyToSend?: MessageReplyRef | null,
    existingLocalId?: string
  ) => {
    if (dmBlocked) return;

    if (existingLocalId) {
      const existing = pendingQueue.find((p) => p.localId === existingLocalId);
      if (!existing || existing.status === 'sending') return;
    }

    const localId = existingLocalId || makeClientMessageId();
    const retryTarget = existingLocalId
      ? pendingQueue.find((p) => p.localId === existingLocalId)
      : undefined;
    const localPreviewUrl = existingLocalId
      ? retryTarget?.previewUrl || ''
      : fileToSend
      ? URL.createObjectURL(fileToSend)
      : '';
    const effectiveReply = existingLocalId ? retryTarget?.replyTo : replyToSend || undefined;

    if (existingLocalId) {
      setPendingQueue((prev) =>
        prev.map((item) =>
          item.localId === existingLocalId
            ? { ...item, status: 'sending', errorMsg: undefined }
            : item
        )
      );
    } else {
      setPendingQueue((prev) => [
        ...prev,
        {
          localId,
          text: textToSend,
          previewUrl: localPreviewUrl,
          file: fileToSend,
          replyTo: effectiveReply,
          status: 'sending',
          createdAtMs: Date.now(),
        },
      ]);
    }

    try {
      await sendMessageToConversation(conv, {
        messageId: localId,
        text: textToSend,
        imageFile: fileToSend,
        replyTo: effectiveReply,
      });
      setPendingQueue((prev) => {
        const item = prev.find((p) => p.localId === localId);
        if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl);
        return prev.filter((p) => p.localId !== localId);
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.failedStatus;
      setPendingQueue((prev) =>
        prev.map((item) =>
          item.localId === localId ? { ...item, status: 'failed', errorMsg: msg } : item
        )
      );
      setValidationError(`${t.uploadErrorTitle}: ${msg}`);
    }
  };

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dmBlocked) return;
    const textToSend = draftText.trim();
    const fileToSend = attachedFile;
    if (!textToSend && !fileToSend) return;

    const replyToSend = replyTarget;
    setValidationError(null);
    if (isTypingRef.current && myUid && currentParticipantSummary) {
      isTypingRef.current = false;
      setConversationTyping(conv.id, myUid, currentParticipantSummary.displayName, false);
    }

    setDraftText('');
    setReplyTarget(null);
    clearAttachment();
    await dispatchSend(textToSend, fileToSend, replyToSend);
  };

  // Overlay menu handlers
  const handlePickReaction = async (msg: ChatMessage, emoji: ChatReactionEmoji) => {
    if (msg.isDeleted || dmBlocked) return;
    closeOverlay();
    try {
      await reactToChatMessage(conv.id, msg, emoji);
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : 'Unable to save reaction.');
    }
  };

  const handleStartReply = (msg: ChatMessage) => {
    if (msg.isDeleted || dmBlocked) return;
    setReplyTarget({
      messageId: msg.id,
      senderName: msg.senderName,
      textPreview: (msg.text || (msg.type === 'image' ? t.photoPreview : '')).slice(0, 140),
      type: msg.type,
    });
    closeOverlay();
    window.setTimeout(() => composerInputRef.current?.focus(), 60);
  };

  const handleCopyText = async (msg: ChatMessage) => {
    if (msg.isDeleted || !msg.text.trim()) return;
    try {
      await navigator.clipboard.writeText(msg.text);
      showToast(t.copiedToast);
    } catch {
      // ignore clipboard permission fallback
    }
    closeOverlay();
  };

  const handleOpenShare = (msg: ChatMessage) => {
    if (msg.isDeleted) return;
    closeOverlay();
    setShareSourceMsg(msg);
  };

  const handleDeleteForMe = async (msg: ChatMessage) => {
    setMenuActionBusy(true);
    try {
      await deleteChatMessageForMe(conv.id, msg.id);
      closeOverlay();
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : 'Unable to hide message.');
      setMenuActionBusy(false);
    }
  };

  const handleDeleteForEveryone = async (msg: ChatMessage) => {
    setMenuActionBusy(true);
    try {
      await deleteChatMessageForEveryone(conv, msg);
      closeOverlay();
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : 'Unable to delete message.');
      setMenuActionBusy(false);
    }
  };

  const scrollToMessageId = (targetId: string) => {
    const el = document.querySelector(`[data-msg-id="${targetId}"]`) as HTMLElement | null;
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedMsgId(targetId);
    window.setTimeout(() => {
      setHighlightedMsgId((prev) => (prev === targetId ? null : prev));
    }, 1500);
  };

  const openSenderProfile = (senderUid: string, fallbackName: string, fallbackAvatar: string) => {
    if (!senderUid || senderUid === myUid) return;
    const fromDir = chatUsersDirectory.find((u) => u.uid === senderUid);
    const fromMem = members.find((m) => m.uid === senderUid);
    setProfileModalUser(
      fromDir || {
        uid: senderUid,
        displayName: fromMem?.displayName || fallbackName,
        username: fromMem?.username || '',
        avatarUrl: fromMem?.avatarUrl || fallbackAvatar,
      }
    );
  };

  // Per-conversation isolated wallpaper style (never mutates global site CSS!)
  const wallpaperMode = chatState?.wallpaperMode || 'default';
  const wallpaperStyle: React.CSSProperties | undefined =
    wallpaperMode === 'color' && chatState?.wallpaperColor
      ? { backgroundColor: chatState.wallpaperColor }
      : wallpaperMode === 'gradient' && chatState?.wallpaperGradient
      ? { backgroundImage: chatState.wallpaperGradient }
      : wallpaperMode === 'image' && chatState?.wallpaperImageUrl
      ? {
          backgroundImage: `url("${chatState.wallpaperImageUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : undefined;

  const headerTitle = conv.type === 'group' ? conv.title : dmPartner?.displayName || 'Chat';
  const headerSubtitle = dmBlocked
    ? t.blockedBadge
    : activeTypers.length > 0
    ? activeTypers.length === 1
      ? `${activeTypers[0].displayName} ${t.typingOne}`
      : `${activeTypers.length} ${t.typingMany}`
    : conv.type === 'group'
    ? `${conv.memberUids.length} ${t.membersCountLabel}`
    : dmPartner?.username || '';

  const renderMessageBubbleContent = (msg: ChatMessage, isMine: boolean) => {
    if (msg.isDeleted) {
      return (
        <span className="text-label-md italic opacity-75 inline-flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            block
          </span>
          <span>{t.deletedMessageNotice}</span>
        </span>
      );
    }

    return (
      <>
        {msg.forwardedFrom?.isForwarded && (
          <div className="inline-flex items-center gap-1 text-[10px] opacity-70">
            <span className="material-symbols-outlined text-[13px] rtl:scale-x-[-1]" aria-hidden="true">
              forward
            </span>
            <span>{t.forwardedLabel}</span>
          </div>
        )}

        {msg.replyTo && msg.replyTo.messageId && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              scrollToMessageId(msg.replyTo!.messageId);
            }}
            className={`text-start rounded-[12px] px-2.5 py-1.5 border-s-2 flex flex-col gap-0.5 cursor-pointer ${
              isMine
                ? 'bg-black/15 dark:bg-white/15 border-current/60'
                : 'bg-black/5 dark:bg-white/10 border-light-primary/60 dark:border-dark-primary/60'
            }`}
          >
            <span className="text-[11px] font-medium truncate opacity-90">
              {msg.replyTo.senderName}
            </span>
            <span className="text-[11px] opacity-75 truncate max-w-[210px]">
              {msg.replyTo.textPreview || t.photoPreview}
            </span>
          </button>
        )}

        {msg.type === 'image' && msg.imageUrl && (
          <button
            type="button"
            onClick={() => {
              if (suppressNextClickRef.current) {
                suppressNextClickRef.current = false;
                return;
              }
              setLightboxUrl(msg.imageUrl);
            }}
            className="rounded-[14px] overflow-hidden max-w-[240px] sm:max-w-[280px] cursor-pointer block"
          >
            <img
              src={msg.imageUrl}
              alt={msg.text || t.photoPreview}
              loading="lazy"
              decoding="async"
              className="w-full max-h-64 object-cover"
            />
          </button>
        )}

        {msg.text && (
          <p className="text-body-md whitespace-pre-wrap break-words leading-relaxed">
            {msg.text}
          </p>
        )}
      </>
    );
  };

  const renderReactionsStrip = (msg: ChatMessage, isMine: boolean) => {
    const entries = Object.entries(msg.reactions || {});
    if (entries.length === 0 || msg.isDeleted) return null;

    const counts = new Map<string, { count: number; mine: boolean }>();
    entries.forEach(([uid, emoji]) => {
      const prev = counts.get(emoji) || { count: 0, mine: false };
      counts.set(emoji, {
        count: prev.count + 1,
        mine: prev.mine || uid === myUid,
      });
    });

    const ordered = CHAT_REACTION_EMOJIS.filter((e) => counts.has(e)).map((e) => ({
      emoji: e,
      ...counts.get(e)!,
    }));
    if (ordered.length === 0) return null;

    return (
      <div
        className={`flex flex-wrap items-center gap-1 mt-1 px-1 ${
          isMine ? 'justify-end' : 'justify-start'
        }`}
      >
        {ordered.map((r) => (
          <button
            key={r.emoji}
            type="button"
            disabled={dmBlocked}
            onClick={() => handlePickReaction(msg, r.emoji)}
            className={`px-2 py-0.5 rounded-full text-[12px] inline-flex items-center gap-1 cursor-pointer transition-transform active:scale-95 ${
              r.mine
                ? 'bg-light-primary/20 dark:bg-dark-primary/25 border border-light-primary/40 dark:border-dark-primary/40 text-light-on-surface dark:text-dark-on-surface'
                : 'ios-glass-pill'
            }`}
          >
            <span>{r.emoji}</span>
            {r.count > 1 && <span className="text-[10px] tabular-nums opacity-85">{r.count}</span>}
          </button>
        ))}
      </div>
    );
  };

  const focusedCanDeleteForEveryone = Boolean(
    focusedMessage &&
      !focusedMessage.isDeleted &&
      (focusedMessage.senderUid === myUid || isGroupAdmin)
  );

  return (
    <div
      style={wallpaperStyle}
      className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto relative transition-all duration-300"
    >
      {/* Frost contrast scrim when a custom image wallpaper is active */}
      {wallpaperMode === 'image' && chatState?.wallpaperImageUrl && (
        <div
          aria-hidden="true"
          className="fixed inset-0 max-w-2xl md:max-w-3xl mx-auto bg-white/40 dark:bg-black/50 pointer-events-none z-0"
        />
      )}

      {/* iOS Glass Chat Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-3 py-2.5 ios-glass-header">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <IosBackButton onClick={onBack} ariaLabel={COPY[language].auth.backLabel} />
          <button
            type="button"
            onClick={() => {
              if (conv.type === 'group') {
                setGroupModalOpen(true);
              } else if (dmPartner) {
                setProfileModalUser(dmPartner);
              }
            }}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-start cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full overflow-hidden border border-white/45 dark:border-white/20 shrink-0 ios-glass-card flex items-center justify-center">
              {conv.type === 'group' ? (
                conv.photoUrl ? (
                  <ArchiveImage src={conv.photoUrl} alt={conv.title} />
                ) : (
                  <span className="material-symbols-outlined text-[18px] opacity-75" aria-hidden="true">
                    groups
                  </span>
                )
              ) : (
                <ArchiveImage
                  src={dmPartner?.avatarUrl || IMAGES.profilePortrait}
                  alt={headerTitle}
                />
              )}
            </div>
            <div className="flex flex-col items-start min-w-0 flex-1">
              <span className="text-title-md font-medium truncate max-w-full text-light-on-surface dark:text-dark-on-surface">
                {headerTitle}
              </span>
              <span
                className={`text-[11px] truncate max-w-full ${
                  dmBlocked
                    ? 'text-light-error dark:text-dark-error font-medium'
                    : 'archive-secondary opacity-80'
                }`}
              >
                {headerSubtitle}
              </span>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {conv.type === 'dm' && dmPartner && (
            <IosNavIconButton
              onClick={() => setProfileModalUser(dmPartner)}
              ariaLabel={t.viewProfileBtn}
            >
              <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
                person_outline
              </span>
            </IosNavIconButton>
          )}
          <IosNavIconButton onClick={() => setWallpaperOpen(true)} ariaLabel={t.wallpaperTitle}>
            <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
              wallpaper
            </span>
          </IosNavIconButton>
          {conv.type === 'group' && (
            <IosNavIconButton
              onClick={() => setGroupModalOpen(true)}
              ariaLabel={t.groupInfoTitle}
            >
              <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
                group
              </span>
            </IosNavIconButton>
          )}
          <IosNavIconButton onClick={() => navigate('media-manager')} ariaLabel={t.mediaBtn}>
            <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
              photo_library
            </span>
          </IosNavIconButton>
        </div>
      </header>

      {/* Real-time Grouped Message Timeline */}
      <main className="relative z-10 flex-1 px-3.5 pt-4 pb-36 flex flex-col overflow-y-auto">
        {statusToast && (
          <div
            role="status"
            className="self-center mb-3 rounded-full ios-glass-modal bg-light-primary/90 dark:bg-dark-primary/90 text-light-on-primary dark:text-dark-on-primary px-4 py-1.5 text-label-sm flex items-center gap-1.5 shadow-sm sticky top-2 z-20"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              check_circle
            </span>
            <span>{statusToast}</span>
          </div>
        )}

        {visibleMessages.length === 0 && activePendingQueue.length === 0 && (
          <div className="my-auto py-16 text-center flex flex-col items-center gap-2">
            <div className="rounded-[24px] ios-glass-card px-6 py-5 max-w-xs flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-[28px] opacity-65" aria-hidden="true">
                chat_bubble_outline
              </span>
              <p className="text-body-md archive-secondary">{t.noMessagesYet}</p>
            </div>
          </div>
        )}

        <AnimatePresence initial={false}>
          {visibleMessages.map((msg, idx) => {
            const isMine = msg.senderUid === myUid;
            const prev = idx > 0 ? visibleMessages[idx - 1] : null;
            const next = idx < visibleMessages.length - 1 ? visibleMessages[idx + 1] : null;

            const isFirstInGroup =
              !prev ||
              prev.senderUid !== msg.senderUid ||
              msg.isDeleted ||
              prev.isDeleted ||
              msg.createdAtMs - prev.createdAtMs > 5 * 60 * 1000;

            const isLastInGroup =
              !next ||
              next.senderUid !== msg.senderUid ||
              msg.isDeleted ||
              next.isDeleted ||
              next.createdAtMs - msg.createdAtMs > 5 * 60 * 1000;

            const isReadByOther = isMine && otherMembersMaxReadMs >= msg.createdAtMs;

            const bubbleRadiusClass = isMine
              ? isFirstInGroup && isLastInGroup
                ? 'rounded-[20px] rounded-ee-[6px]'
                : isFirstInGroup
                ? 'rounded-[20px] rounded-ee-[6px]'
                : isLastInGroup
                ? 'rounded-[20px] rounded-se-[6px] rounded-ee-[6px]'
                : 'rounded-[20px] rounded-se-[6px] rounded-ee-[6px]'
              : isFirstInGroup && isLastInGroup
              ? 'rounded-[20px] rounded-es-[6px]'
              : isFirstInGroup
              ? 'rounded-[20px] rounded-es-[6px]'
              : isLastInGroup
              ? 'rounded-[20px] rounded-ss-[6px] rounded-es-[6px]'
              : 'rounded-[20px] rounded-ss-[6px] rounded-es-[6px]';

            return (
              <motion.div
                key={msg.id}
                data-msg-id={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={fade}
                className={`group flex flex-col max-w-[84%] sm:max-w-[74%] ${
                  isFirstInGroup ? 'mt-3' : 'mt-0.5'
                } ${isMine ? 'self-end items-end' : 'self-start items-start'} ${
                  highlightedMsgId === msg.id ? 'ring-2 ring-light-primary/40 rounded-[22px]' : ''
                }`}
              >
                {conv.type === 'group' && !isMine && isFirstInGroup && (
                  <button
                    type="button"
                    onClick={() =>
                      openSenderProfile(msg.senderUid, msg.senderName, msg.senderAvatarUrl)
                    }
                    className="text-[11px] archive-secondary ps-9 pe-2 mb-0.5 opacity-80 hover:opacity-100 cursor-pointer"
                  >
                    {msg.senderName}
                  </button>
                )}

                <div
                  className={`flex items-end gap-2 ${
                    isMine ? 'flex-row-reverse' : 'flex-row'
                  } max-w-full`}
                >
                  {/* Incoming cluster avatar once at end of cluster */}
                  {!isMine && (
                    <div className="w-7 h-7 shrink-0 mb-0.5">
                      {isLastInGroup && (
                        <button
                          type="button"
                          onClick={() =>
                            openSenderProfile(msg.senderUid, msg.senderName, msg.senderAvatarUrl)
                          }
                          className="w-7 h-7 rounded-full overflow-hidden border border-white/40 ios-glass-card block cursor-pointer"
                          aria-label={msg.senderName}
                        >
                          <ArchiveImage
                            src={msg.senderAvatarUrl || IMAGES.profilePortrait}
                            alt={msg.senderName}
                          />
                        </button>
                      )}
                    </div>
                  )}

                  <div
                    onPointerDown={(e) => handleMessagePointerDown(e, msg)}
                    onPointerMove={handleMessagePointerMove}
                    onPointerUp={cancelLongPress}
                    onPointerCancel={cancelLongPress}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      openMessageOverlay(msg);
                    }}
                    className={`select-none px-3.5 py-2 shadow-sm flex flex-col gap-1.5 transition-transform active:scale-[0.99] ${bubbleRadiusClass} ${
                      msg.isDeleted
                        ? 'ios-glass-card opacity-75 text-light-on-surface dark:text-dark-on-surface'
                        : isMine
                        ? 'bg-light-primary/95 dark:bg-dark-primary/95 text-light-on-primary dark:text-dark-on-primary border border-white/20'
                        : 'ios-glass-card text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {renderMessageBubbleContent(msg, isMine)}
                  </div>

                  {/* Subtle desktop action trigger */}
                  <button
                    type="button"
                    onClick={() => openMessageOverlay(msg)}
                    aria-label={t.convActionsTitle}
                    className="hidden sm:inline-flex opacity-0 group-hover:opacity-65 hover:!opacity-100 p-1 rounded-full cursor-pointer transition-opacity self-center"
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                      more_horiz
                    </span>
                  </button>
                </div>

                {/* Reaction pills */}
                <div className={!isMine ? 'ps-7' : ''}>{renderReactionsStrip(msg, isMine)}</div>

                {/* Compact footer once at end of message group */}
                {isLastInGroup && (
                  <div
                    className={`flex items-center gap-1.5 px-1.5 mt-0.5 ${
                      !isMine ? 'ps-9' : ''
                    }`}
                  >
                    <span className="text-[10px] archive-secondary opacity-65 tabular-nums">
                      {formatClock(msg.createdAtMs, language)}
                    </span>
                    {isMine && !msg.isDeleted && (
                      <span
                        className={`text-[10px] inline-flex items-center gap-0.5 ${
                          isReadByOther
                            ? 'text-light-primary dark:text-dark-primary font-medium'
                            : 'archive-secondary opacity-65'
                        }`}
                      >
                        · {isReadByOther ? t.readStatus : t.sentStatus}
                      </span>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}

          {/* Outgoing / Failed Queue Items */}
          {activePendingQueue.map((item) => (
            <motion.div
              key={item.localId}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={fade}
              className="mt-1.5 self-end items-end flex flex-col max-w-[82%] sm:max-w-[72%]"
            >
              <div
                className={`px-3.5 py-2.5 rounded-[20px] rounded-ee-[6px] border flex flex-col gap-2 ${
                  item.status === 'failed'
                    ? 'bg-light-error-container/90 dark:bg-dark-error-container/90 text-light-on-error-container dark:text-dark-on-error-container border-light-error/40'
                    : 'bg-light-primary/75 dark:bg-dark-primary/75 text-light-on-primary dark:text-dark-on-primary border-white/20'
                }`}
              >
                {item.replyTo && item.replyTo.messageId && (
                  <div className="rounded-[10px] px-2.5 py-1 bg-black/15 border-s-2 border-current/60 text-[11px] opacity-85">
                    <div className="font-medium truncate">{item.replyTo.senderName}</div>
                    <div className="truncate opacity-80">{item.replyTo.textPreview}</div>
                  </div>
                )}
                {item.previewUrl && (
                  <img
                    src={item.previewUrl}
                    alt={t.photoPreview}
                    className="rounded-[14px] max-w-[220px] max-h-56 object-cover opacity-85"
                  />
                )}
                {item.text && <p className="text-body-md whitespace-pre-wrap">{item.text}</p>}
                {item.status === 'failed' && (
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-current/15 text-[11px]">
                    <span className="truncate">{item.errorMsg || t.failedStatus}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          dispatchSend(item.text, item.file, item.replyTo, item.localId)
                        }
                        className="underline font-medium cursor-pointer"
                      >
                        {t.retrySend}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingQueue((prev) =>
                            prev.filter((p) => p.localId !== item.localId)
                          )
                        }
                        className="opacity-75 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <span className="text-[10px] archive-secondary opacity-70 px-1.5 mt-0.5">
                {item.status === 'sending' ? t.sendingStatus : t.failedStatus}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Live Typing Bubble */}
        <AnimatePresence>
          {activeTypers.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={fade}
              className="mt-2 self-start rounded-full ios-glass-pill px-3.5 py-1.5 text-label-sm archive-secondary inline-flex items-center gap-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70 animate-pulse" />
              <span>
                {activeTypers[0].displayName} {t.typingOne}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </main>

      {/* Bottom Dock: Blocked Notice OR Floating iOS Glass Composer */}
      <div className="fixed bottom-3 inset-x-3 md:max-w-2xl md:mx-auto z-30 flex flex-col gap-2">
        {validationError && (
          <div className="rounded-[16px] ios-glass-modal border border-light-error/35 px-3.5 py-2 text-label-sm text-light-error dark:text-dark-error flex items-center justify-between gap-2">
            <span>{validationError}</span>
            <button
              type="button"
              onClick={() => setValidationError(null)}
              className="text-xs opacity-75 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {dmBlocked ? (
          <div className="rounded-[22px] ios-glass-dock px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-[20px] text-light-error dark:text-dark-error shrink-0" aria-hidden="true">
                block
              </span>
              <span className="text-body-md archive-secondary">
                {dmBlockedByMe ? t.blockedBannerBlocker : t.blockedBannerBlocked}
              </span>
            </div>
            {dmBlockedByMe && dmPartner && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await unblockUser(dmPartner.uid);
                    showToast(t.unblockSuccessToast);
                  } catch {
                    // ignore
                  }
                }}
                className="px-3.5 py-1.5 rounded-full ios-glass-pill text-label-md shrink-0 cursor-pointer ios-pressable"
              >
                {t.unblockUserBtn}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Active Reply Preview Bar */}
            <AnimatePresence>
              {replyTarget && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={fade}
                  className="rounded-[18px] ios-glass-dock px-3.5 py-2 flex items-center justify-between gap-2.5 border-s-4 border-light-primary dark:border-dark-primary"
                >
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-[11px] font-medium text-light-primary dark:text-dark-primary truncate">
                      {t.replyingToLabel} · {replyTarget.senderName}
                    </span>
                    <span className="text-label-md archive-secondary truncate">
                      {replyTarget.textPreview || t.photoPreview}
                    </span>
                  </div>
                  <IosNavIconButton
                    onClick={() => setReplyTarget(null)}
                    ariaLabel={t.cancelReplyAria}
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      close
                    </span>
                  </IosNavIconButton>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Pre-send Image Attachment Preview with Cancel */}
            <AnimatePresence>
              {attachedPreviewUrl && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={spring}
                  className="self-start rounded-[20px] ios-glass-dock p-2 flex items-center gap-2.5"
                >
                  <img
                    src={attachedPreviewUrl}
                    alt={t.photoPreview}
                    className="w-14 h-14 rounded-[12px] object-cover"
                  />
                  <div className="flex flex-col pe-2">
                    <span className="text-label-md">{t.photoPreview}</span>
                    <span className="text-[11px] archive-secondary truncate max-w-[160px]">
                      {attachedFile?.name}
                    </span>
                  </div>
                  <IosNavIconButton onClick={clearAttachment} ariaLabel={t.cancelBtn}>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      close
                    </span>
                  </IosNavIconButton>
                </motion.div>
              )}
            </AnimatePresence>

            <form
              onSubmit={handleSendSubmit}
              className="rounded-[28px] ios-glass-dock px-2.5 py-1.5 flex items-center gap-1.5"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,.jfif"
                onChange={handleFileSelect}
                className="hidden"
              />
              <IosNavIconButton
                onClick={() => fileInputRef.current?.click()}
                ariaLabel={t.attachImageAria}
              >
                <span className="material-symbols-outlined text-[21px] opacity-80" aria-hidden="true">
                  add_photo_alternate
                </span>
              </IosNavIconButton>

              <input
                ref={composerInputRef}
                type="text"
                maxLength={4000}
                value={draftText}
                onChange={(e) => handleTypingChange(e.target.value)}
                placeholder={t.messagePlaceholder}
                className="flex-1 bg-transparent border-0 outline-none text-body-md px-1.5 py-2 text-light-on-surface dark:text-dark-on-surface placeholder:opacity-55"
              />

              <motion.button
                type="submit"
                disabled={!draftText.trim() && !attachedFile}
                aria-label={t.sendAria}
                whileHover={{ opacity: 0.78 }}
                whileTap={{ scale: 0.9 }}
                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] bg-transparent border-0 outline-none text-light-primary dark:text-dark-primary cursor-pointer disabled:opacity-30 disabled:cursor-default"
              >
                <span
                  className="material-symbols-outlined material-symbols-filled text-[22px] rtl:rotate-180"
                  aria-hidden="true"
                >
                  arrow_upward
                </span>
              </motion.button>
            </form>
          </>
        )}
      </div>

      {/* Long-Press / Right-Click Floating Spotlight Overlay */}
      <AnimatePresence>
        {focusedMessage && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t.convActionsTitle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={closeOverlay}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm flex flex-col gap-3"
            >
              {/* Quick Emoji Reaction Bar */}
              {!focusedMessage.isDeleted && !dmBlocked && (
                <div className="rounded-full ios-glass-modal px-3 py-2 flex items-center justify-between gap-1 shadow-xl">
                  {CHAT_REACTION_EMOJIS.map((emoji) => {
                    const active = focusedMessage.reactions?.[myUid] === emoji;
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handlePickReaction(focusedMessage, emoji)}
                        className={`w-10 h-10 rounded-full text-[22px] flex items-center justify-center cursor-pointer transition-transform active:scale-90 hover:scale-110 ${
                          active ? 'bg-light-primary/25 dark:bg-dark-primary/30 scale-105' : ''
                        }`}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Elevated Floating Message Preview */}
              <div
                className={`px-4 py-2.5 rounded-[22px] shadow-2xl flex flex-col gap-1.5 max-h-[34vh] overflow-y-auto ${
                  focusedMessage.isDeleted
                    ? 'ios-glass-card text-light-on-surface dark:text-dark-on-surface'
                    : focusedMessage.senderUid === myUid
                    ? 'bg-light-primary/95 dark:bg-dark-primary/95 text-light-on-primary dark:text-dark-on-primary border border-white/25'
                    : 'ios-glass-modal text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {conv.type === 'group' && focusedMessage.senderUid !== myUid && (
                  <span className="text-[11px] opacity-75">{focusedMessage.senderName}</span>
                )}
                {renderMessageBubbleContent(
                  focusedMessage,
                  focusedMessage.senderUid === myUid
                )}
              </div>

              {/* Message Context Options Menu */}
              <div className="rounded-[24px] ios-glass-modal overflow-hidden shadow-xl text-light-on-surface dark:text-dark-on-surface">
                {!deleteStepOpen ? (
                  <div className="divide-y divide-white/20 dark:divide-white/10">
                    {!focusedMessage.isDeleted && !dmBlocked && (
                      <button
                        type="button"
                        onClick={() => handleStartReply(focusedMessage)}
                        className="w-full px-4 py-3 text-start text-body-md flex items-center justify-between hover:bg-white/25 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <span>{t.replyAction}</span>
                        <span className="material-symbols-outlined text-[19px] opacity-75" aria-hidden="true">
                          reply
                        </span>
                      </button>
                    )}

                    {!focusedMessage.isDeleted && focusedMessage.text.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleCopyText(focusedMessage)}
                        className="w-full px-4 py-3 text-start text-body-md flex items-center justify-between hover:bg-white/25 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <span>{t.copyTextAction}</span>
                        <span className="material-symbols-outlined text-[19px] opacity-75" aria-hidden="true">
                          content_copy
                        </span>
                      </button>
                    )}

                    {!focusedMessage.isDeleted && (
                      <button
                        type="button"
                        onClick={() => handleOpenShare(focusedMessage)}
                        className="w-full px-4 py-3 text-start text-body-md flex items-center justify-between hover:bg-white/25 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <span>{t.shareAction}</span>
                        <span className="material-symbols-outlined text-[19px] opacity-75 rtl:scale-x-[-1]" aria-hidden="true">
                          forward
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteStepOpen(true)}
                      className="w-full px-4 py-3 text-start text-body-md text-light-error dark:text-dark-error flex items-center justify-between hover:bg-light-error-container/20 transition-colors cursor-pointer"
                    >
                      <span>{t.deleteMessageAction}</span>
                      <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                        delete_outline
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="p-4 flex flex-col gap-2.5">
                    <span className="text-title-md">{t.deleteMessageConfirmTitle}</span>
                    <p className="text-label-md archive-secondary leading-relaxed">
                      {t.deleteMessageConfirmDesc}
                    </p>
                    <div className="flex flex-col gap-2 pt-1">
                      <button
                        type="button"
                        disabled={menuActionBusy}
                        onClick={() => handleDeleteForMe(focusedMessage)}
                        className="w-full py-2.5 rounded-full ios-glass-pill text-label-lg cursor-pointer disabled:opacity-60"
                      >
                        {t.deleteMessageForMeBtn}
                      </button>
                      {focusedCanDeleteForEveryone && (
                        <button
                          type="button"
                          disabled={menuActionBusy}
                          onClick={() => handleDeleteForEveryone(focusedMessage)}
                          className="w-full py-2.5 rounded-full bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-label-lg cursor-pointer disabled:opacity-60"
                        >
                          {t.deleteMessageForEveryoneBtn}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={menuActionBusy}
                        onClick={() => setDeleteStepOpen(false)}
                        className="w-full py-2 rounded-full text-label-md archive-secondary cursor-pointer"
                      >
                        {t.cancelBtn}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen Image Lightbox */}
      <AnimatePresence>
        {lightboxUrl && (
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => setLightboxUrl(null)}
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          >
            <div className="absolute top-4 end-4">
              <IosNavIconButton
                onClick={() => setLightboxUrl(null)}
                ariaLabel={t.closeBtn}
                className="text-white"
              >
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  close
                </span>
              </IosNavIconButton>
            </div>
            <img
              src={lightboxUrl}
              alt={t.photoPreview}
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[86vh] rounded-[20px] object-contain shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <WallpaperModal
        open={wallpaperOpen}
        convId={conv.id}
        currentState={chatState}
        onClose={() => setWallpaperOpen(false)}
        onSaved={(kind) => {
          showToast(kind === 'reset' ? t.wallpaperResetToast : t.wallpaperSavedToast);
        }}
      />

      {conv.type === 'group' && (
        <GroupManageModal
          open={groupModalOpen}
          conv={conv}
          members={members}
          onClose={() => setGroupModalOpen(false)}
          onLeftGroup={onBack}
          onStatusToast={showToast}
        />
      )}

      <ChatUserProfileModal
        open={Boolean(profileModalUser)}
        user={profileModalUser}
        onClose={() => setProfileModalUser(null)}
        onStatusToast={showToast}
      />

      <ShareMessageModal
        open={Boolean(shareSourceMsg)}
        sourceMsg={shareSourceMsg}
        sourceIsGroup={conv.type === 'group'}
        onClose={() => setShareSourceMsg(null)}
        onShared={() => showToast(t.shareSuccessToast)}
      />
    </div>
  );
};
