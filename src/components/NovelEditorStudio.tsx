import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, Reorder, useDragControls } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import {
  countWords,
  createChapterInFirestore,
  deleteChapterInFirestore,
  reorderChaptersInFirestore,
  saveChapterInFirestore,
  subscribeNovelChapters,
} from '../services/novelsFirestore';
import { getPageTransition, getSpringTransition } from '../motionConfig';
import {
  ChapterLineSpacing,
  ChapterTextAlign,
  EntryStatus,
  Novel,
  NovelChapter,
} from '../types';
import { NovelBlockRenderer } from './NovelBlockRenderer';
import { IosBackButton } from './IosNavIcons';

interface NovelEditorStudioProps {
  novel: Novel;
  onExit: () => void;
  onEditNovelDetails: (novel: Novel) => void;
}

type SaveState = 'saved' | 'saving' | 'unsaved' | 'error';

interface ChapterRowProps {
  chapter: NovelChapter;
  index: number;
  totalCount: number;
  active: boolean;
  dir: 'ltr' | 'rtl';
  wordsLabel: string;
  chapterPublishedLabel: string;
  chapterHiddenLabel: string;
  moveUpLabel: string;
  moveDownLabel: string;
  renameLabel: string;
  deleteLabel: string;
  onSelect: () => void;
  onMove: (delta: -1 | 1) => void;
  onRename: (newTitle: string) => void;
  onToggleVisibility: () => void;
  onRequestDelete: () => void;
}

const ChapterReorderRow: React.FC<ChapterRowProps> = ({
  chapter,
  index,
  totalCount,
  active,
  dir,
  wordsLabel,
  chapterPublishedLabel,
  chapterHiddenLabel,
  moveUpLabel,
  moveDownLabel,
  renameLabel,
  deleteLabel,
  onSelect,
  onMove,
  onRename,
  onToggleVisibility,
  onRequestDelete,
}) => {
  const dragControls = useDragControls();
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(chapter.title);

  useEffect(() => {
    setTitleDraft(chapter.title);
  }, [chapter.title]);

  const commitRename = () => {
    setEditingTitle(false);
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== chapter.title) {
      onRename(trimmed);
    } else {
      setTitleDraft(chapter.title);
    }
  };

  return (
    <Reorder.Item
      value={chapter}
      dragListener={false}
      dragControls={dragControls}
      className={`rounded-[16px] p-2.5 flex flex-col gap-1.5 border transition-colors ${
        active
          ? 'bg-light-primary/14 dark:bg-dark-primary/18 border-light-primary/40 dark:border-dark-primary/40 shadow-xs'
          : 'ios-glass-pill border-white/25 dark:border-white/10'
      }`}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onPointerDown={(e) => dragControls.start(e)}
          aria-label="Drag to reorder"
          className="touch-none cursor-grab active:cursor-grabbing p-1 rounded-[8px] opacity-65 hover:opacity-100 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            drag_indicator
          </span>
        </button>

        <span className="w-6 h-6 rounded-full ios-glass-pill text-label-sm tabular-nums inline-flex items-center justify-center shrink-0">
          {index + 1}
        </span>

        {editingTitle ? (
          <input
            type="text"
            autoFocus
            value={titleDraft}
            dir={dir}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename();
              if (e.key === 'Escape') {
                setTitleDraft(chapter.title);
                setEditingTitle(false);
              }
            }}
            className="flex-1 min-w-0 px-2 py-1 rounded-[8px] ios-glass-input text-label-md"
          />
        ) : (
          <button
            type="button"
            dir={dir}
            onClick={onSelect}
            className="flex-1 min-w-0 text-start cursor-pointer"
          >
            <span className="block truncate archive-heading text-label-lg text-light-on-surface dark:text-dark-on-surface">
              {chapter.title}
            </span>
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-1 ps-1">
        <span className="text-[11px] archive-secondary tabular-nums opacity-80 truncate">
          {chapter.wordCount.toLocaleString()} {wordsLabel} ·{' '}
          {chapter.status === 'published' ? chapterPublishedLabel : chapterHiddenLabel}
        </span>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(-1)}
            aria-label={moveUpLabel}
            className="w-6 h-6 rounded-full inline-flex items-center justify-center opacity-70 hover:opacity-100 disabled:opacity-25 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              keyboard_arrow_up
            </span>
          </button>
          <button
            type="button"
            disabled={index === totalCount - 1}
            onClick={() => onMove(1)}
            aria-label={moveDownLabel}
            className="w-6 h-6 rounded-full inline-flex items-center justify-center opacity-70 hover:opacity-100 disabled:opacity-25 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              keyboard_arrow_down
            </span>
          </button>
          <button
            type="button"
            onClick={() => setEditingTitle(true)}
            aria-label={renameLabel}
            className="w-6 h-6 rounded-full inline-flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              edit
            </span>
          </button>
          <button
            type="button"
            onClick={onToggleVisibility}
            aria-label={chapter.status === 'published' ? chapterPublishedLabel : chapterHiddenLabel}
            className="w-6 h-6 rounded-full inline-flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              {chapter.status === 'published' ? 'visibility' : 'visibility_off'}
            </span>
          </button>
          <button
            type="button"
            disabled={totalCount <= 1}
            onClick={onRequestDelete}
            aria-label={deleteLabel}
            className="w-6 h-6 rounded-full inline-flex items-center justify-center text-light-error dark:text-dark-error opacity-75 hover:opacity-100 disabled:opacity-25 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              delete
            </span>
          </button>
        </div>
      </div>
    </Reorder.Item>
  );
};

export const NovelEditorStudio: React.FC<NovelEditorStudioProps> = ({
  novel,
  onExit,
  onEditNovelDetails,
}) => {
  const { language, activeAppearance, isOwnerAuthed, ownerUid } = useApp();
  const t = COPY[language].novels;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const [chapters, setChapters] = useState<NovelChapter[]>([]);
  const [activeChapterId, setActiveChapterId] = useState<string>('');
  const [focusMode, setFocusMode] = useState(false);
  const [chaptersOpenMobile, setChaptersOpenMobile] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  // Active editor form state
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftAlign, setDraftAlign] = useState<ChapterTextAlign>('start');
  const [draftSpacing, setDraftSpacing] = useState<ChapterLineSpacing>('comfortable');
  const [draftStatus, setDraftStatus] = useState<EntryStatus>('published');
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [resumedBanner, setResumedBanner] = useState(false);
  const [studioError, setStudioError] = useState<string | null>(null);
  const [deleteTargetChapter, setDeleteTargetChapter] = useState<NovelChapter | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const cursorOffsetRef = useRef<number>(0);
  const dirtyRef = useRef<boolean>(false);
  const loadedChapterIdRef = useRef<string>('');
  const initialResumeHandledRef = useRef<boolean>(false);
  const chaptersRef = useRef<NovelChapter[]>([]);

  useEffect(() => {
    chaptersRef.current = chapters;
  }, [chapters]);

  // Subscribe to all novel chapters (owner gets both published & drafts)
  useEffect(() => {
    if (!isOwnerAuthed || !ownerUid) return;
    const unsub = subscribeNovelChapters(novel.id, ownerUid, (list) => {
      setChapters(list);
      if (list.length === 0) return;

      if (!initialResumeHandledRef.current) {
        initialResumeHandledRef.current = true;
        const resumeTarget =
          list.find((c) => c.id === novel.lastEditedChapterId) || list[0];
        setActiveChapterId(resumeTarget.id);
        if (novel.lastEditedPosition > 0 || resumeTarget.cursorOffset > 0) {
          setResumedBanner(true);
          setTimeout(() => setResumedBanner(false), 3200);
        }
      } else if (!list.some((c) => c.id === activeChapterId)) {
        setActiveChapterId(list[0].id);
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novel.id, isOwnerAuthed, ownerUid]);

  // Populate editor fields whenever activeChapterId changes
  useEffect(() => {
    const ch = chapters.find((c) => c.id === activeChapterId);
    if (!ch || loadedChapterIdRef.current === ch.id) return;

    loadedChapterIdRef.current = ch.id;
    dirtyRef.current = false;
    setDraftTitle(ch.title);
    setDraftContent(ch.content);
    setDraftAlign(ch.textAlign);
    setDraftSpacing(ch.lineSpacing);
    setDraftStatus(ch.status);
    setSaveState('saved');

    const resumePos =
      ch.id === novel.lastEditedChapterId && novel.lastEditedPosition > 0
        ? Math.min(novel.lastEditedPosition, ch.content.length)
        : Math.min(ch.cursorOffset || 0, ch.content.length);
    cursorOffsetRef.current = resumePos;

    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        try {
          el.setSelectionRange(resumePos, resumePos);
        } catch {
          // ignore
        }
      }
    });
  }, [activeChapterId, chapters, novel.lastEditedChapterId, novel.lastEditedPosition]);

  const persistActiveChapter = useCallback(
    async (overrides?: {
      title?: string;
      content?: string;
      textAlign?: ChapterTextAlign;
      lineSpacing?: ChapterLineSpacing;
      status?: EntryStatus;
      chapterId?: string;
    }) => {
      const targetId = overrides?.chapterId || loadedChapterIdRef.current;
      if (!targetId || !isOwnerAuthed) return;

      setSaveState('saving');
      dirtyRef.current = false;
      try {
        await saveChapterInFirestore({
          novelId: novel.id,
          chapterId: targetId,
          title: overrides?.title ?? draftTitle,
          content: overrides?.content ?? draftContent,
          textAlign: overrides?.textAlign ?? draftAlign,
          lineSpacing: overrides?.lineSpacing ?? draftSpacing,
          cursorOffset: cursorOffsetRef.current,
          status: overrides?.status ?? draftStatus,
          allChapters: chaptersRef.current,
        });
        setSaveState('saved');
      } catch {
        dirtyRef.current = true;
        setSaveState('error');
      }
    },
    [novel.id, draftTitle, draftContent, draftAlign, draftSpacing, draftStatus, isOwnerAuthed]
  );

  // Debounced autosave while typing or changing chapter style
  useEffect(() => {
    if (!dirtyRef.current || !loadedChapterIdRef.current) return;
    setSaveState('unsaved');
    const timer = window.setTimeout(() => {
      persistActiveChapter();
    }, 1450);
    return () => window.clearTimeout(timer);
  }, [draftTitle, draftContent, draftAlign, draftSpacing, draftStatus, persistActiveChapter]);

  const markDirty = () => {
    dirtyRef.current = true;
    setSaveState('unsaved');
  };

  const handleSelectChapter = async (nextId: string) => {
    if (nextId === activeChapterId) {
      setChaptersOpenMobile(false);
      return;
    }
    if (dirtyRef.current && loadedChapterIdRef.current) {
      await persistActiveChapter();
    }
    loadedChapterIdRef.current = '';
    setActiveChapterId(nextId);
    setChaptersOpenMobile(false);
  };

  const handleExitStudio = async () => {
    if (dirtyRef.current && loadedChapterIdRef.current) {
      await persistActiveChapter();
    }
    onExit();
  };

  const handleCreateChapter = async () => {
    if (!isOwnerAuthed) return;
    setStudioError(null);
    if (dirtyRef.current && loadedChapterIdRef.current) {
      await persistActiveChapter();
    }
    const nextNum = chapters.length + 1;
    const defaultName = `${t.defaultChapterTitle} ${nextNum}`;
    try {
      const newId = await createChapterInFirestore({
        novel,
        title: defaultName,
        orderIndex: chapters.length,
        status: novel.status,
      });
      loadedChapterIdRef.current = '';
      setActiveChapterId(newId);
      setPreviewMode(false);
      setChaptersOpenMobile(false);
    } catch (err) {
      setSaveState('error');
      setStudioError(err instanceof Error ? err.message : t.stateError);
    }
  };

  const handleReorder = async (nextOrder: NovelChapter[]) => {
    const normalized = nextOrder.map((ch, idx) => ({ ...ch, orderIndex: idx }));
    setChapters(normalized);
    setStudioError(null);
    try {
      await reorderChaptersInFirestore(novel.id, normalized);
    } catch (err) {
      setSaveState('error');
      setStudioError(err instanceof Error ? err.message : t.stateError);
    }
  };

  const handleMoveStep = async (chapterId: string, delta: -1 | 1) => {
    const idx = chapters.findIndex((c) => c.id === chapterId);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= chapters.length) return;
    const copy = [...chapters];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    await handleReorder(copy);
  };

  const handleRenameChapter = async (ch: NovelChapter, newTitle: string) => {
    setStudioError(null);
    try {
      if (ch.id === activeChapterId) {
        setDraftTitle(newTitle);
        await persistActiveChapter({ chapterId: ch.id, title: newTitle });
      } else {
        await saveChapterInFirestore({
          novelId: novel.id,
          chapterId: ch.id,
          title: newTitle,
          content: ch.content,
          textAlign: ch.textAlign,
          lineSpacing: ch.lineSpacing,
          cursorOffset: ch.cursorOffset,
          status: ch.status,
          allChapters: chapters,
        });
      }
    } catch (err) {
      setSaveState('error');
      setStudioError(err instanceof Error ? err.message : t.stateError);
    }
  };

  const handleToggleChapterVisibility = async (ch: NovelChapter) => {
    const nextStatus: EntryStatus = ch.status === 'published' ? 'draft' : 'published';
    setStudioError(null);
    try {
      if (ch.id === activeChapterId) {
        setDraftStatus(nextStatus);
        await persistActiveChapter({ chapterId: ch.id, status: nextStatus });
      } else {
        await saveChapterInFirestore({
          novelId: novel.id,
          chapterId: ch.id,
          title: ch.title,
          content: ch.content,
          textAlign: ch.textAlign,
          lineSpacing: ch.lineSpacing,
          cursorOffset: ch.cursorOffset,
          status: nextStatus,
          allChapters: chapters,
        });
      }
    } catch (err) {
      setSaveState('error');
      setStudioError(err instanceof Error ? err.message : t.stateError);
    }
  };

  const handleConfirmDeleteChapter = async () => {
    if (!deleteTargetChapter || chapters.length <= 1) return;
    const target = deleteTargetChapter;
    setDeleteTargetChapter(null);
    setStudioError(null);
    try {
      await deleteChapterInFirestore(novel.id, target.id, chapters);
      if (target.id === activeChapterId) {
        loadedChapterIdRef.current = '';
        const remaining = chapters.filter((c) => c.id !== target.id);
        if (remaining[0]) setActiveChapterId(remaining[0].id);
      }
    } catch (err) {
      setSaveState('error');
      setStudioError(err instanceof Error ? err.message : t.stateError);
    }
  };

  // Text formatting insertions inside textarea
  const insertSnippet = (mode: 'h1' | 'h2' | 'bold' | 'italic' | 'divider') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? draftContent.length;
    const end = el.selectionEnd ?? start;
    const selected = draftContent.slice(start, end);
    let inserted = '';
    let nextCursor = start;

    if (mode === 'bold') {
      const inner = selected || 'text';
      inserted = `**${inner}**`;
      nextCursor = start + 2 + inner.length;
    } else if (mode === 'italic') {
      const inner = selected || 'text';
      inserted = `*${inner}*`;
      nextCursor = start + 1 + inner.length;
    } else if (mode === 'h1') {
      const prefix = start > 0 && draftContent[start - 1] !== '\n' ? '\n# ' : '# ';
      inserted = `${prefix}${selected}`;
      nextCursor = start + inserted.length;
    } else if (mode === 'h2') {
      const prefix = start > 0 && draftContent[start - 1] !== '\n' ? '\n## ' : '## ';
      inserted = `${prefix}${selected}`;
      nextCursor = start + inserted.length;
    } else {
      inserted = '\n\n***\n\n';
      nextCursor = start + inserted.length;
    }

    const updated = draftContent.slice(0, start) + inserted + draftContent.slice(end);
    setDraftContent(updated);
    cursorOffsetRef.current = nextCursor;
    markDirty();

    requestAnimationFrame(() => {
      el.focus();
      try {
        el.setSelectionRange(nextCursor, nextCursor);
      } catch {
        // ignore
      }
    });
  };

  const updateCursorFromTextarea = () => {
    const el = textareaRef.current;
    if (el) {
      cursorOffsetRef.current = el.selectionStart ?? 0;
    }
  };

  if (!isOwnerAuthed) {
    return null;
  }

  const currentChapterIndex = Math.max(
    0,
    chapters.findIndex((c) => c.id === activeChapterId)
  );
  const currentWordCount = countWords(draftContent);
  const liveTotalWords = chapters.reduce(
    (sum, ch) => sum + (ch.id === activeChapterId ? currentWordCount : ch.wordCount),
    0
  );

  const textareaAlignClass =
    draftAlign === 'center'
      ? 'text-center'
      : draftAlign === 'justify'
      ? 'text-justify'
      : novel.languageDir === 'rtl'
      ? 'text-right'
      : 'text-start';

  const textareaLeadingClass =
    draftSpacing === 'compact'
      ? 'leading-[1.65]'
      : draftSpacing === 'airy'
      ? 'leading-[2.15]'
      : 'leading-[1.9]';

  const saveLabel =
    saveState === 'saving'
      ? t.stateSaving
      : saveState === 'unsaved'
      ? t.stateUnsaved
      : saveState === 'error'
      ? t.stateError
      : t.stateSaved;

  const renderChaptersPanel = () => (
    <div className="flex flex-col gap-3 h-full">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col min-w-0">
          <span className="text-label-sm archive-secondary truncate">{novel.title}</span>
          <span className="text-title-md text-light-on-surface dark:text-dark-on-surface">
            {t.tocTitle} ({chapters.length})
          </span>
        </div>
        <button
          type="button"
          onClick={() => onEditNovelDetails(novel)}
          aria-label={t.editNovelBtn}
          className="w-8 h-8 rounded-full ios-glass-pill inline-flex items-center justify-center cursor-pointer ios-pressable shrink-0"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            tune
          </span>
        </button>
      </div>

      <span className="text-[11px] archive-secondary opacity-75">{t.dragReorderHint}</span>

      <Reorder.Group
        axis="y"
        values={chapters}
        onReorder={handleReorder}
        className="flex flex-col gap-2 overflow-y-auto pr-0.5 max-h-[56vh] lg:max-h-[calc(100vh-300px)]"
      >
        {chapters.map((ch, idx) => (
          <ChapterReorderRow
            key={ch.id}
            chapter={{
              ...ch,
              wordCount: ch.id === activeChapterId ? currentWordCount : ch.wordCount,
            }}
            index={idx}
            totalCount={chapters.length}
            active={ch.id === activeChapterId}
            dir={novel.languageDir}
            wordsLabel={t.wordsLabel}
            chapterPublishedLabel={t.chapterPublished}
            chapterHiddenLabel={t.chapterHidden}
            moveUpLabel={t.moveUp}
            moveDownLabel={t.moveDown}
            renameLabel={t.renameChapterLabel}
            deleteLabel={t.deleteChapterBtn}
            onSelect={() => handleSelectChapter(ch.id)}
            onMove={(delta) => handleMoveStep(ch.id, delta)}
            onRename={(newTitle) => handleRenameChapter(ch, newTitle)}
            onToggleVisibility={() => handleToggleChapterVisibility(ch)}
            onRequestDelete={() => setDeleteTargetChapter(ch)}
          />
        ))}
      </Reorder.Group>

      <button
        type="button"
        onClick={handleCreateChapter}
        className="w-full py-2.5 px-4 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md inline-flex items-center justify-center gap-1.5 cursor-pointer ios-pressable mt-auto"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          add
        </span>
        <span>{t.newChapterBtn}</span>
      </button>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={fade}
      className="flex flex-col gap-4 pb-28 max-w-5xl mx-auto w-full"
    >
      {/* Top Studio Bar */}
      <div className="rounded-[22px] ios-glass-card px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <IosBackButton
            onClick={handleExitStudio}
            label={t.backToShelfBtn}
            ariaLabel={t.backToShelfBtn}
          />

          {!focusMode && (
            <button
              type="button"
              onClick={() => setChaptersOpenMobile((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1 px-3 min-h-[34px] rounded-full ios-glass-pill text-label-md cursor-pointer ios-pressable"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                format_list_numbered
              </span>
              <span>{t.chaptersListBtn}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Save State Indicator */}
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-label-sm ios-glass-pill ${
              saveState === 'error'
                ? 'text-light-error dark:text-dark-error'
                : 'archive-secondary'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                saveState === 'saved'
                  ? 'bg-emerald-500'
                  : saveState === 'saving'
                  ? 'bg-amber-400 animate-pulse'
                  : saveState === 'error'
                  ? 'bg-rose-500'
                  : 'bg-sky-400'
              }`}
              aria-hidden="true"
            />
            <span>{saveLabel}</span>
          </span>

          <button
            type="button"
            onClick={() => setFocusMode((v) => !v)}
            className="inline-flex items-center gap-1 px-3 min-h-[34px] rounded-full ios-glass-pill text-label-md cursor-pointer ios-pressable"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {focusMode ? 'fullscreen_exit' : 'fullscreen'}
            </span>
            <span className="hidden sm:inline">
              {focusMode ? t.focusModeOn : t.focusModeOff}
            </span>
          </button>

          <button
            type="button"
            disabled={saveState === 'saving'}
            onClick={() => persistActiveChapter()}
            className="inline-flex items-center gap-1 px-4 min-h-[34px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer disabled:opacity-60 ios-pressable"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              save
            </span>
            <span>{t.saveChapterBtn}</span>
          </button>
        </div>
      </div>

      {/* Resumed Writing Notification */}
      <AnimatePresence>
        {resumedBanner && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={fade}
            className="rounded-[16px] ios-glass-pill px-4 py-2 text-label-sm archive-secondary flex items-center gap-2 self-center"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              history
            </span>
            <span>{t.resumedHint}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {studioError && (
        <div className="rounded-[16px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-4 py-2.5 text-label-md flex items-center justify-between gap-2">
          <span>{studioError}</span>
          <button
            type="button"
            onClick={() => setStudioError(null)}
            className="text-xs opacity-75 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Studio Workspace */}
      <div className="flex flex-col lg:flex-row gap-4 items-start">
        {/* Desktop Chapters Sidebar */}
        {!focusMode && (
          <aside className="hidden lg:flex w-72 shrink-0 rounded-[24px] ios-glass-card p-4 flex-col sticky top-16">
            {renderChaptersPanel()}
          </aside>
        )}

        {/* Mobile Chapters Collapsible Drawer */}
        <AnimatePresence>
          {!focusMode && chaptersOpenMobile && (
            <motion.aside
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={spring}
              className="lg:hidden w-full overflow-hidden rounded-[24px] ios-glass-card p-4"
            >
              {renderChaptersPanel()}
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Wide Distraction-Free Prose Canvas */}
        <section
          className={`flex-1 min-w-0 w-full rounded-[28px] ios-glass-card p-5 sm:p-8 flex flex-col gap-4 ${
            focusMode ? 'max-w-3xl mx-auto' : ''
          }`}
        >
          {/* Chapter Index & Word Stats */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/25 dark:border-white/10">
            <span className="text-label-sm archive-secondary uppercase tracking-wider">
              {t.chapterPrefix} {currentChapterIndex + 1} / {Math.max(1, chapters.length)}
            </span>
            <div className="flex items-center gap-3 text-label-sm archive-secondary tabular-nums">
              <span>
                {currentWordCount.toLocaleString()} {t.chapterWords}
              </span>
              <span>·</span>
              <span>
                {liveTotalWords.toLocaleString()} {t.totalNovelWords}
              </span>
            </div>
          </div>

          {/* Chapter Title */}
          <input
            type="text"
            dir={novel.languageDir}
            value={draftTitle}
            onChange={(e) => {
              setDraftTitle(e.target.value);
              markDirty();
            }}
            placeholder={t.chapterTitlePlaceholder}
            className={`w-full bg-transparent border-0 outline-none archive-heading text-headline-md text-light-on-surface dark:text-dark-on-surface placeholder:opacity-40 ${
              novel.languageDir === 'rtl' ? 'text-right' : 'text-start'
            }`}
          />

          {/* Formatting & Layout Glass Toolbar */}
          <div className="rounded-[18px] ios-glass-pill p-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                disabled={previewMode}
                onClick={() => insertSnippet('h1')}
                title={t.toolbarH1}
                className="px-2.5 h-8 rounded-[10px] hover:bg-white/30 dark:hover:bg-white/10 text-label-md cursor-pointer disabled:opacity-35"
              >
                H1
              </button>
              <button
                type="button"
                disabled={previewMode}
                onClick={() => insertSnippet('h2')}
                title={t.toolbarH2}
                className="px-2.5 h-8 rounded-[10px] hover:bg-white/30 dark:hover:bg-white/10 text-label-md cursor-pointer disabled:opacity-35"
              >
                H2
              </button>
              <button
                type="button"
                disabled={previewMode}
                onClick={() => insertSnippet('bold')}
                title={t.toolbarBold}
                className="px-2.5 h-8 rounded-[10px] hover:bg-white/30 dark:hover:bg-white/10 font-bold text-label-md cursor-pointer disabled:opacity-35"
              >
                B
              </button>
              <button
                type="button"
                disabled={previewMode}
                onClick={() => insertSnippet('italic')}
                title={t.toolbarItalic}
                className="px-2.5 h-8 rounded-[10px] hover:bg-white/30 dark:hover:bg-white/10 italic text-label-md cursor-pointer disabled:opacity-35"
              >
                I
              </button>
              <button
                type="button"
                disabled={previewMode}
                onClick={() => insertSnippet('divider')}
                title={t.toolbarDivider}
                className="px-2.5 h-8 rounded-[10px] hover:bg-white/30 dark:hover:bg-white/10 text-label-sm cursor-pointer disabled:opacity-35"
              >
                ***
              </button>

              <span className="w-px h-4 bg-white/30 dark:bg-white/15 mx-1" aria-hidden="true" />

              {(
                [
                  { id: 'start', icon: 'format_align_left', label: t.toolbarAlignStart },
                  { id: 'center', icon: 'format_align_center', label: t.toolbarAlignCenter },
                  { id: 'justify', icon: 'format_align_justify', label: t.toolbarAlignJustify },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setDraftAlign(opt.id);
                    markDirty();
                  }}
                  title={opt.label}
                  className={`w-8 h-8 rounded-[10px] inline-flex items-center justify-center cursor-pointer ${
                    draftAlign === opt.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'hover:bg-white/30 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {opt.icon}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <select
                value={draftSpacing}
                onChange={(e) => {
                  setDraftSpacing(e.target.value as ChapterLineSpacing);
                  markDirty();
                }}
                aria-label="Line spacing"
                className="px-2.5 h-8 rounded-[10px] ios-glass-input text-label-sm text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="compact">{t.spacingCompact}</option>
                <option value="comfortable">{t.spacingComfortable}</option>
                <option value="airy">{t.spacingAiry}</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  setDraftStatus((prev) => (prev === 'published' ? 'draft' : 'published'));
                  markDirty();
                }}
                className="px-2.5 h-8 rounded-[10px] ios-glass-input text-label-sm inline-flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {draftStatus === 'published' ? 'visibility' : 'visibility_off'}
                </span>
                <span>{draftStatus === 'published' ? t.chapterPublished : t.chapterHidden}</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewMode((v) => !v)}
                className={`px-3 h-8 rounded-[10px] text-label-sm inline-flex items-center gap-1 cursor-pointer ${
                  previewMode
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'hover:bg-white/30 dark:hover:bg-white/10'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {previewMode ? 'edit_note' : 'chrome_reader_mode'}
                </span>
                <span>{previewMode ? t.writeMode : t.previewMode}</span>
              </button>
            </div>
          </div>

          {/* Writing Area vs Safe Formatted Preview */}
          {previewMode ? (
            <div className="min-h-[52vh] py-3 px-1">
              <NovelBlockRenderer
                content={draftContent}
                dir={novel.languageDir}
                textAlign={draftAlign}
                lineSpacing={draftSpacing}
              />
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              dir={novel.languageDir}
              value={draftContent}
              onChange={(e) => {
                cursorOffsetRef.current = e.target.selectionStart ?? 0;
                setDraftContent(e.target.value);
                markDirty();
              }}
              onClick={updateCursorFromTextarea}
              onKeyUp={updateCursorFromTextarea}
              onSelect={updateCursorFromTextarea}
              placeholder={t.editorPlaceholder}
              className={`w-full min-h-[55vh] resize-y bg-transparent border-0 outline-none text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:opacity-45 ${textareaAlignClass} ${textareaLeadingClass}`}
            />
          )}
        </section>
      </div>

      {/* Delete Chapter Confirmation Modal */}
      <AnimatePresence>
        {deleteTargetChapter && (
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => setDeleteTargetChapter(null)}
            className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
              className="rounded-[24px] ios-glass-modal p-5 w-full max-w-sm flex flex-col gap-4 text-light-on-surface dark:text-dark-on-surface"
            >
              <h3 className="text-title-lg">{deleteTargetChapter.title}</h3>
              <p className="text-body-md archive-secondary">{t.confirmDeleteChapter}</p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTargetChapter(null)}
                  className="px-4 py-2 rounded-full ios-glass-pill text-label-md cursor-pointer"
                >
                  ✕
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteChapter}
                  className="px-4 py-2 rounded-full bg-light-error dark:bg-dark-error text-white text-label-md cursor-pointer ios-pressable"
                >
                  {t.deleteChapterBtn}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
