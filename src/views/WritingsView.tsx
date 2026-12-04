import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { INITIAL_CHAPTERS } from '../data/initialData';
import {
  deleteStorageAsset,
  MAX_IMAGE_FILE_BYTES,
  uploadImageAssetToStorage,
} from '../services/appearanceFirestore';
import { validateImageUploadStrict } from '../utils/fileValidation';
import {
  createNovelInFirestore,
  deleteNovelInFirestore,
  materializeSampleNovelInFirestore,
  updateNovelInFirestore,
} from '../services/novelsFirestore';
import { getPageTransition, getSpringTransition } from '../motionConfig';
import { EntryStatus, Novel, WritingCategory, WritingEntry } from '../types';
import { ArchiveImage } from '../components/ArchiveImage';
import { NovelReader } from '../components/NovelReader';
import { NovelEditorStudio } from '../components/NovelEditorStudio';
import { IosBackButton, IosNavIconButton } from '../components/IosNavIcons';

type WritingsSectionTab = 'articles' | 'novels';

export const WritingsView: React.FC = () => {
  const {
    language,
    toggleLanguage,
    writings,
    novels,
    hasFirestoreNovels,
    selectedWritingId,
    setSelectedWritingId,
    addWriting,
    comments,
    addComment,
    activeAppearance,
    isOwnerAuthed,
    ownerUid,
  } = useApp();

  const t = COPY[language].writings;
  const nt = COPY[language].novels;
  const langBtn = COPY[language].langButton;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const [sectionTab, setSectionTab] = useState<WritingsSectionTab>('articles');
  const [activeCat, setActiveCat] = useState<'all' | WritingCategory>('all');
  const [readerItem, setReaderItem] = useState<WritingEntry | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);

  const [newCat, setNewCat] = useState<WritingCategory>('note');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');

  const [noteAuthor, setNoteAuthor] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteSent, setNoteSent] = useState(false);

  // Novel Shelf / Reader / Studio states
  const [readingNovelId, setReadingNovelId] = useState<string | null>(null);
  const [studioNovelId, setStudioNovelId] = useState<string | null>(null);
  const [novelModalOpen, setNovelModalOpen] = useState(false);
  const [editingNovel, setEditingNovel] = useState<Novel | null>(null);
  const [deleteNovelTarget, setDeleteNovelTarget] = useState<Novel | null>(null);
  const [materializingSample, setMaterializingSample] = useState(false);
  const [studioError, setStudioError] = useState<string | null>(null);

  // Novel Create/Edit Modal Form
  const [novelTitle, setNovelTitle] = useState('');
  const [novelDesc, setNovelDesc] = useState('');
  const [novelDir, setNovelDir] = useState<'rtl' | 'ltr'>(language === 'ar' ? 'rtl' : 'ltr');
  const [novelStatus, setNovelStatus] = useState<EntryStatus>('published');
  const [novelCoverUrl, setNovelCoverUrl] = useState('');
  const [novelCoverStoragePath, setNovelCoverStoragePath] = useState('');
  const [oldCoverStorageToDelete, setOldCoverStorageToDelete] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [savingNovel, setSavingNovel] = useState(false);
  const [novelFormError, setNovelFormError] = useState<string | null>(null);
  const [coverSuccessMsg, setCoverSuccessMsg] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const publishedWritings = writings.filter((w) => w.status === 'published');
  const visibleNovels = isOwnerAuthed ? novels : novels.filter((n) => n.status === 'published');

  const activeReadingNovel = readingNovelId
    ? visibleNovels.find((n) => n.id === readingNovelId) || null
    : null;
  const activeStudioNovel =
    studioNovelId && isOwnerAuthed
      ? novels.find((n) => n.id === studioNovelId) || null
      : null;

  useEffect(() => {
    if (selectedWritingId) {
      const found = publishedWritings.find((w) => w.id === selectedWritingId);
      if (found) {
        setSectionTab('articles');
        setReadingNovelId(null);
        setStudioNovelId(null);
        setReaderItem(found);
      }
      setSelectedWritingId(null);
    }
  }, [selectedWritingId, publishedWritings, setSelectedWritingId]);

  const filteredWritings = publishedWritings.filter(
    (w) => activeCat === 'all' || w.category === activeCat
  );

  const categoryChips: { id: 'all' | WritingCategory; label: string }[] = [
    { id: 'all', label: t.all },
    { id: 'note', label: t.notes },
    { id: 'thought', label: t.thoughts },
    { id: 'journal', label: t.journal },
    { id: 'quote', label: t.quotes },
  ];

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwnerAuthed || !newTitle.trim() || !newBody.trim()) return;
    const created = addWriting(newCat, newTitle, newBody);
    setNewTitle('');
    setNewBody('');
    setComposeOpen(false);
    setReaderItem(created);
  };

  const handleSubmitNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!readerItem || !noteText.trim()) return;
    addComment(noteAuthor || 'Visitor', noteText, readerItem.id, readerItem.title);
    setNoteAuthor('');
    setNoteText('');
    setNoteSent(true);
    setTimeout(() => setNoteSent(false), 3000);
  };

  const approvedNotes = readerItem
    ? comments.filter((c) => c.targetId === readerItem.id && c.status === 'approved')
    : [];

  // Open Novel Create/Edit Modal
  const openCreateNovelModal = () => {
    setEditingNovel(null);
    setNovelTitle('');
    setNovelDesc('');
    setNovelDir(language === 'ar' ? 'rtl' : 'ltr');
    setNovelStatus('published');
    setNovelCoverUrl('');
    setNovelCoverStoragePath('');
    setOldCoverStorageToDelete('');
    setNovelFormError(null);
    setCoverSuccessMsg(null);
    setNovelModalOpen(true);
  };

  const openEditNovelModal = (novel: Novel) => {
    setEditingNovel(novel);
    setNovelTitle(novel.title);
    setNovelDesc(novel.description);
    setNovelDir(novel.languageDir);
    setNovelStatus(novel.status);
    setNovelCoverUrl(novel.coverUrl);
    setNovelCoverStoragePath(novel.coverStoragePath);
    setOldCoverStorageToDelete('');
    setNovelFormError(null);
    setCoverSuccessMsg(null);
    setNovelModalOpen(true);
  };

  const handleCoverSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !isOwnerAuthed || !ownerUid) return;

    const check = await validateImageUploadStrict(file, MAX_IMAGE_FILE_BYTES, { language });
    if (!check.ok) {
      setNovelFormError(
        check.reason === 'file_too_large' ? nt.coverTooLarge : check.message || nt.coverInvalidType
      );
      setCoverSuccessMsg(null);
      return;
    }

    setUploadingCover(true);
    setNovelFormError(null);
    setCoverSuccessMsg(null);
    try {
      const uploaded = await uploadImageAssetToStorage(
        file,
        'novel-covers',
        ownerUid,
        check.ext,
        language
      );
      if (novelCoverStoragePath && novelCoverStoragePath !== uploaded.storagePath) {
        setOldCoverStorageToDelete(novelCoverStoragePath);
      }
      setNovelCoverUrl(uploaded.url);
      setNovelCoverStoragePath(uploaded.storagePath);
      setCoverSuccessMsg(nt.coverUploadedSuccess);
    } catch (err) {
      setNovelFormError(err instanceof Error ? err.message : 'Cover upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleRemoveCover = () => {
    if (novelCoverStoragePath) {
      setOldCoverStorageToDelete(novelCoverStoragePath);
    }
    setNovelCoverUrl('');
    setNovelCoverStoragePath('');
    setCoverSuccessMsg(null);
  };

  const handleSaveNovel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwnerAuthed || !novelTitle.trim()) return;
    setSavingNovel(true);
    setNovelFormError(null);
    try {
      if (editingNovel) {
        await updateNovelInFirestore(editingNovel.id, {
          title: novelTitle.trim(),
          description: novelDesc.trim(),
          coverUrl: novelCoverUrl,
          coverStoragePath: novelCoverStoragePath,
          languageDir: novelDir,
          status: novelStatus,
        });
      } else {
        const createdId = await createNovelInFirestore({
          title: novelTitle.trim(),
          description: novelDesc.trim(),
          coverUrl: novelCoverUrl,
          coverStoragePath: novelCoverStoragePath,
          languageDir: novelDir,
          status: novelStatus,
        });
        setSectionTab('novels');
        setReadingNovelId(null);
        setStudioNovelId(createdId);
      }

      if (oldCoverStorageToDelete) {
        try {
          await deleteStorageAsset(oldCoverStorageToDelete);
        } catch {
          // ignore cleanup errors
        }
      }
      setNovelModalOpen(false);
    } catch (err) {
      setNovelFormError(err instanceof Error ? err.message : 'Unable to save novel.');
    } finally {
      setSavingNovel(false);
    }
  };

  const handleOpenStudio = async (novel: Novel) => {
    if (!isOwnerAuthed) return;
    setStudioError(null);
    if (!hasFirestoreNovels && novel.id.startsWith('novel-sample-')) {
      setMaterializingSample(true);
      try {
        const realId = await materializeSampleNovelInFirestore(
          novel,
          INITIAL_CHAPTERS[novel.id] || []
        );
        setReadingNovelId(null);
        setStudioNovelId(realId);
      } catch (err) {
        setStudioError(err instanceof Error ? err.message : 'Unable to open Writing Studio.');
      } finally {
        setMaterializingSample(false);
      }
      return;
    }
    setReadingNovelId(null);
    setStudioNovelId(novel.id);
  };

  const handleConfirmDeleteNovel = async () => {
    if (!deleteNovelTarget || !isOwnerAuthed) return;
    const target = deleteNovelTarget;
    setDeleteNovelTarget(null);
    setStudioError(null);
    if (studioNovelId === target.id) setStudioNovelId(null);
    if (readingNovelId === target.id) setReadingNovelId(null);
    try {
      await deleteNovelInFirestore(target);
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Unable to delete novel.');
    }
  };

  const handleToggleNovelStatus = async (novel: Novel) => {
    if (!isOwnerAuthed) return;
    setStudioError(null);
    if (!hasFirestoreNovels && novel.id.startsWith('novel-sample-')) {
      await handleOpenStudio(novel);
      return;
    }
    const nextStatus: EntryStatus = novel.status === 'published' ? 'draft' : 'published';
    try {
      await updateNovelInFirestore(novel.id, { status: nextStatus });
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Unable to update novel visibility.');
    }
  };

  const containerWidthClass = activeStudioNovel ? 'max-w-5xl' : 'max-w-2xl md:max-w-3xl';

  return (
    <div className={`min-h-screen flex flex-col ${containerWidthClass} mx-auto relative`}>
      {/* Compact Native iOS Glass Top App Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 ios-glass-header">
        <h1 className="text-title-lg text-light-on-surface dark:text-dark-on-surface">
          {sectionTab === 'novels' && activeStudioNovel ? nt.studioTitle : t.title}
        </h1>
        <div className="flex items-center gap-2">
          {sectionTab === 'articles' && !readerItem && isOwnerAuthed && (
            <button
              type="button"
              onClick={() => setComposeOpen(true)}
              aria-label="New writing"
              className="inline-flex items-center gap-1 px-3.5 min-h-[36px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer whitespace-nowrap ios-pressable"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                edit
              </span>
              <span>{t.writeBtn}</span>
            </button>
          )}
          {sectionTab === 'novels' && isOwnerAuthed && !activeStudioNovel && !activeReadingNovel && (
            <button
              type="button"
              onClick={openCreateNovelModal}
              className="inline-flex items-center gap-1 px-3.5 min-h-[36px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer whitespace-nowrap ios-pressable"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
              <span>{nt.newNovelBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleLanguage}
            className="px-3.5 min-h-[36px] rounded-full ios-glass-pill text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer whitespace-nowrap ios-pressable"
          >
            {langBtn}
          </button>
        </div>
      </header>

      {/* Primary Section Switcher: Articles & Notes vs My Novels */}
      {!readerItem && !activeReadingNovel && !activeStudioNovel && (
        <div className="px-4 pt-3">
          <div className="rounded-full ios-glass-pill p-1 grid grid-cols-2 gap-1">
            {(
              [
                { id: 'articles', label: nt.tabArticles, icon: 'article' },
                { id: 'novels', label: nt.tabNovels, icon: 'menu_book' },
              ] as const
            ).map((tab) => {
              const active = sectionTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSectionTab(tab.id)}
                  className={`py-2 px-3 rounded-full text-label-sm sm:text-label-md inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ios-pressable truncate ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                      : 'archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                    {tab.icon}
                  </span>
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {sectionTab === 'novels' ? (
        activeStudioNovel ? (
          <div key={`studio-${activeStudioNovel.id}`} className="flex-1 px-4 pt-4">
            <NovelEditorStudio
              novel={activeStudioNovel}
              onExit={() => setStudioNovelId(null)}
              onEditNovelDetails={openEditNovelModal}
            />
          </div>
        ) : activeReadingNovel ? (
          <div key={`novel-reader-${activeReadingNovel.id}`} className="flex-1 px-4 pt-4">
            <NovelReader
              novel={activeReadingNovel}
              onBackToShelf={() => setReadingNovelId(null)}
              onOpenStudio={isOwnerAuthed ? () => handleOpenStudio(activeReadingNovel) : undefined}
            />
          </div>
        ) : (
            /* My Novels Showcase / Shelf */
            <motion.main
              key="novels-shelf"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={fade}
              className="flex-1 px-4 pt-4 pb-32 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between px-1">
                <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {nt.shelfTitle}
                </h2>
                <span className="text-label-sm archive-secondary tabular-nums">
                  {visibleNovels.length}
                </span>
              </div>

              {studioError && (
                <div className="rounded-[16px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-4 py-2.5 text-label-md">
                  {studioError}
                </div>
              )}

              {visibleNovels.length === 0 ? (
                <div className="rounded-[24px] ios-glass-card p-8 text-center flex flex-col items-center gap-3">
                  <span className="material-symbols-outlined text-[40px] opacity-60" aria-hidden="true">
                    menu_book
                  </span>
                  <h3 className="text-title-md">{nt.emptyNovelsTitle}</h3>
                  <p className="text-body-md archive-secondary max-w-sm">{nt.emptyNovelsDesc}</p>
                  {isOwnerAuthed && (
                    <button
                      type="button"
                      onClick={openCreateNovelModal}
                      className="mt-1 px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer ios-pressable"
                    >
                      {nt.newNovelBtn}
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5">
                  {visibleNovels.map((novel) => (
                    <motion.article
                      key={novel.id}
                      transition={spring}
                      dir={novel.languageDir}
                      className="rounded-[24px] ios-glass-card p-4 flex flex-col sm:flex-row gap-4"
                    >
                      {/* Cover Thumbnail */}
                      <button
                        type="button"
                        onClick={() => setReadingNovelId(novel.id)}
                        className="w-28 sm:w-32 aspect-[2/3] rounded-[16px] overflow-hidden border border-white/40 dark:border-white/15 bg-light-surface-container dark:bg-dark-surface-container-high shrink-0 shadow-sm cursor-pointer self-center sm:self-start ios-pressable"
                      >
                        {novel.coverUrl ? (
                          <ArchiveImage src={novel.coverUrl} alt={novel.title} />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center opacity-50">
                            <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                              auto_stories
                            </span>
                          </div>
                        )}
                      </button>

                      {/* Metadata & Actions */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {isOwnerAuthed && (
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                                    novel.status === 'published'
                                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  }`}
                                >
                                  {novel.status === 'published'
                                    ? nt.statusPublished
                                    : nt.statusDraft}
                                </span>
                              )}
                              <span className="text-label-sm archive-secondary tabular-nums">
                                {novel.chapterCount} {nt.chaptersLabel} ·{' '}
                                {novel.totalWordCount.toLocaleString()} {nt.wordsLabel}
                              </span>
                            </div>

                            {isOwnerAuthed && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleToggleNovelStatus(novel)}
                                  title={
                                    novel.status === 'published'
                                      ? nt.hideDraft
                                      : nt.publishVisible
                                  }
                                  className="w-8 h-8 rounded-full ios-glass-pill inline-flex items-center justify-center cursor-pointer ios-pressable"
                                >
                                  <span
                                    className="material-symbols-outlined text-[16px]"
                                    aria-hidden="true"
                                  >
                                    {novel.status === 'published'
                                      ? 'visibility'
                                      : 'visibility_off'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditNovelModal(novel)}
                                  title={nt.editNovelBtn}
                                  className="w-8 h-8 rounded-full ios-glass-pill inline-flex items-center justify-center cursor-pointer ios-pressable"
                                >
                                  <span
                                    className="material-symbols-outlined text-[16px]"
                                    aria-hidden="true"
                                  >
                                    edit
                                  </span>
                                </button>
                                {hasFirestoreNovels && (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteNovelTarget(novel)}
                                    title={nt.deleteNovelBtn}
                                    className="w-8 h-8 rounded-full ios-glass-pill text-light-error dark:text-dark-error inline-flex items-center justify-center cursor-pointer ios-pressable"
                                  >
                                    <span
                                      className="material-symbols-outlined text-[16px]"
                                      aria-hidden="true"
                                    >
                                      delete
                                    </span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          <h3 className="archive-heading text-title-lg text-light-on-surface dark:text-dark-on-surface">
                            {novel.title}
                          </h3>

                          {novel.description && (
                            <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-3">
                              {novel.description}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {isOwnerAuthed && (
                            <button
                              type="button"
                              disabled={materializingSample}
                              onClick={() => handleOpenStudio(novel)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer disabled:opacity-60 ios-pressable"
                            >
                              <span
                                className="material-symbols-outlined text-[17px]"
                                aria-hidden="true"
                              >
                                edit_note
                              </span>
                              <span>
                                {!hasFirestoreNovels && novel.id.startsWith('novel-sample-')
                                  ? nt.copySampleToEditBtn
                                  : nt.continueWritingBtn}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setReadingNovelId(novel.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full ios-glass-pill text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer ios-pressable"
                          >
                            <span
                              className="material-symbols-outlined text-[17px]"
                              aria-hidden="true"
                            >
                              auto_stories
                            </span>
                            <span>{nt.readNovelBtn}</span>
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              )}
            </motion.main>
          )
        ) : !readerItem ? (
          <motion.main
            key="writings-list"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={fade}
            className="flex-1 px-4 pt-4 pb-32 flex flex-col gap-4"
          >
            <div
              className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
              role="group"
              aria-label="Writing categories"
            >
              {categoryChips.map((chip) => {
                const on = activeCat === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setActiveCat(chip.id)}
                    className={`shrink-0 px-4 min-h-[36px] rounded-full text-label-md cursor-pointer whitespace-nowrap ios-pressable ${
                      on
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                        : 'ios-glass-pill archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3">
              {filteredWritings.map((item) => (
                <motion.article
                  key={item.id}
                  whileTap={{ scale: 0.985 }}
                  transition={spring}
                  dir={item.dir}
                  className={`rounded-[20px] ios-glass-card p-4 ${
                    item.dir === 'rtl' ? 'text-right' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setReaderItem(item)}
                    className={`w-full flex flex-col gap-2 cursor-pointer ${
                      item.dir === 'rtl' ? 'text-right' : 'text-start'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                        {item.meta}
                      </span>
                      <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline tabular-nums">
                        {item.date}
                      </span>
                    </div>

                    {item.category === 'quote' ? (
                      <>
                        <blockquote className="archive-heading text-title-md text-light-on-surface dark:text-dark-on-surface italic">
                          {item.excerpt}
                        </blockquote>
                        {item.authorNote && (
                          <span className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {item.authorNote}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {item.title}
                        </h2>
                        <p
                          className={`${
                            item.dir === 'rtl' ? 'text-body-arabic' : 'text-body-md'
                          } archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant`}
                        >
                          {item.excerpt}
                        </p>
                      </>
                    )}
                  </button>
                </motion.article>
              ))}
            </div>
          </motion.main>
        ) : (
          <motion.article
            key={`reader-${readerItem.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={fade}
            className="flex-1 px-4 pt-4 pb-32 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <IosBackButton
                onClick={() => setReaderItem(null)}
                label={t.archiveBack}
                ariaLabel={t.archiveBack}
              />
              <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline tabular-nums">
                {readerItem.date}
              </span>
            </div>

            <div
              dir={readerItem.dir}
              className="rounded-[24px] ios-glass-card p-6 flex flex-col gap-4"
            >
              <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                {readerItem.meta}
              </span>
              <h2 className="text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface">
                {readerItem.title}
              </h2>
              <div className="flex flex-col gap-4 text-body-lg text-light-on-surface dark:text-dark-on-surface">
                {readerItem.paragraphs.map((p, idx) => (
                  <p key={idx} className={readerItem.dir === 'rtl' ? 'text-body-arabic' : ''}>
                    {p}
                  </p>
                ))}
              </div>
            </div>

            {/* Reader Notes & Comment Submission */}
            <section className="rounded-[24px] ios-glass-card p-5 flex flex-col gap-3">
              <h3 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
                {t.readerNotes}
              </h3>
              {approvedNotes.length > 0 && (
                <div className="flex flex-col gap-2.5 pb-2 border-b border-white/25 dark:border-white/10">
                  {approvedNotes.map((c) => (
                    <div key={c.id} className="flex flex-col gap-0.5">
                      <div className="flex items-center justify-between">
                        <span className="archive-heading text-label-md text-light-on-surface dark:text-dark-on-surface">
                          {c.author}
                        </span>
                        <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline tabular-nums">
                          {c.date}
                        </span>
                      </div>
                      <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {c.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmitNote} className="flex flex-col gap-2.5">
                <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                  {t.leaveNote}
                </span>
                <input
                  type="text"
                  value={noteAuthor}
                  onChange={(e) => setNoteAuthor(e.target.value)}
                  placeholder={t.yourName}
                  className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
                <textarea
                  rows={2}
                  required
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder={t.notePlaceholder}
                  className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
                <div className="flex items-center justify-between gap-2">
                  {noteSent ? (
                    <span className="text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      {t.noteSubmitted}
                    </span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    className="px-4 min-h-[36px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer ios-pressable"
                  >
                    {t.submitNote}
                  </button>
                </div>
              </form>
            </section>
          </motion.article>
        )}

      {/* Add Writing Modal / Sheet (Owner) */}
      <AnimatePresence>
        {composeOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t.newWriting}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => setComposeOpen(false)}
            className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
              className="rounded-[26px] ios-glass-modal p-5 w-full max-w-md text-light-on-surface dark:text-dark-on-surface"
            >
              <header className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-title-lg">{t.newWriting}</h2>
                  <span className="text-label-sm px-2.5 py-0.5 rounded-full ios-glass-pill archive-secondary">
                    {t.ownerTag}
                  </span>
                </div>
                <IosNavIconButton onClick={() => setComposeOpen(false)} ariaLabel="Close">
                  <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
                    close
                  </span>
                </IosNavIconButton>
              </header>
              <form onSubmit={handlePublish} className="flex flex-col gap-3">
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value as WritingCategory)}
                  className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
                >
                  <option value="note">Personal Note</option>
                  <option value="thought">Thought</option>
                  <option value="journal">Journal Entry</option>
                  <option value="quote">Quotation</option>
                </select>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={t.titlePlaceholder}
                  className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
                <textarea
                  rows={5}
                  required
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder={t.bodyPlaceholder}
                  className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer ios-pressable"
                >
                  {t.publishEntry}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Owner-Only Create / Edit Novel Modal */}
      <AnimatePresence>
        {novelModalOpen && isOwnerAuthed && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={editingNovel ? nt.modalEditTitle : nt.modalCreateTitle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => setNovelModalOpen(false)}
            className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
              className="rounded-[28px] ios-glass-modal p-5 w-full max-w-lg max-h-[92vh] overflow-y-auto text-light-on-surface dark:text-dark-on-surface flex flex-col gap-4"
            >
              <header className="flex items-center justify-between">
                <h2 className="text-title-lg">
                  {editingNovel ? nt.modalEditTitle : nt.modalCreateTitle}
                </h2>
                <IosNavIconButton onClick={() => setNovelModalOpen(false)} ariaLabel="Close">
                  <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
                    close
                  </span>
                </IosNavIconButton>
              </header>

              <form onSubmit={handleSaveNovel} className="flex flex-col gap-3.5">
                {/* Cover Upload Row */}
                <div className="flex items-center gap-4 rounded-[18px] ios-glass-pill p-3">
                  <div className="w-16 aspect-[2/3] rounded-[12px] overflow-hidden border border-white/40 dark:border-white/15 bg-light-surface-container dark:bg-dark-surface-container-high shrink-0">
                    {novelCoverUrl ? (
                      <ArchiveImage src={novelCoverUrl} alt="Novel cover preview" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center opacity-45">
                        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                          menu_book
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 min-w-0 flex-1">
                    <span className="text-label-md">{nt.novelCoverLabel}</span>
                    <span className="text-[11px] archive-secondary opacity-80">
                      {nt.coverHint}
                    </span>
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,.jfif"
                      onChange={handleCoverSelected}
                      className="hidden"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={uploadingCover}
                        onClick={() => coverInputRef.current?.click()}
                        className="px-3.5 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-sm cursor-pointer disabled:opacity-60 ios-pressable"
                      >
                        {uploadingCover ? nt.uploadingCoverBtn : nt.uploadCoverBtn}
                      </button>
                      {novelCoverUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveCover}
                          className="px-3 py-1.5 rounded-full ios-glass-pill text-label-sm text-light-error dark:text-dark-error cursor-pointer"
                        >
                          {nt.removeCoverBtn}
                        </button>
                      )}
                    </div>
                    {coverSuccessMsg && (
                      <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                        {coverSuccessMsg}
                      </span>
                    )}
                  </div>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-label-md">{nt.novelTitleLabel}</span>
                  <input
                    type="text"
                    required
                    dir={novelDir}
                    value={novelTitle}
                    onChange={(e) => setNovelTitle(e.target.value)}
                    placeholder={nt.novelTitlePlaceholder}
                    className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-md">{nt.novelDescLabel}</span>
                  <textarea
                    rows={3}
                    dir={novelDir}
                    value={novelDesc}
                    onChange={(e) => setNovelDesc(e.target.value)}
                    placeholder={nt.novelDescPlaceholder}
                    className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-label-md">{nt.directionLabel}</span>
                    <select
                      value={novelDir}
                      onChange={(e) => setNovelDir(e.target.value === 'ltr' ? 'ltr' : 'rtl')}
                      className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
                    >
                      <option value="rtl">{nt.dirRtl}</option>
                      <option value="ltr">{nt.dirLtr}</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-label-md">{nt.visibilityLabel}</span>
                    <select
                      value={novelStatus}
                      onChange={(e) =>
                        setNovelStatus(e.target.value === 'draft' ? 'draft' : 'published')
                      }
                      className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
                    >
                      <option value="published">{nt.publishVisible}</option>
                      <option value="draft">{nt.hideDraft}</option>
                    </select>
                  </label>
                </div>

                {novelFormError && (
                  <p className="text-label-sm text-light-error dark:text-dark-error">
                    {novelFormError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingNovel || uploadingCover}
                  className="w-full py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer disabled:opacity-60 ios-pressable"
                >
                  {savingNovel ? nt.savingNovelBtn : nt.saveNovelBtn}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Owner-Only Delete Novel Confirmation Modal */}
      <AnimatePresence>
        {deleteNovelTarget && isOwnerAuthed && (
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => setDeleteNovelTarget(null)}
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
              <h3 className="text-title-lg">{deleteNovelTarget.title}</h3>
              <p className="text-body-md archive-secondary">{nt.confirmDeleteNovel}</p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteNovelTarget(null)}
                  className="px-4 py-2 rounded-full ios-glass-pill text-label-md cursor-pointer"
                >
                  ✕
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteNovel}
                  className="px-4 py-2 rounded-full bg-light-error dark:bg-dark-error text-white text-label-md cursor-pointer ios-pressable"
                >
                  {nt.deleteNovelBtn}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
