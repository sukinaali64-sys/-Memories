import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { INITIAL_CHAPTERS } from '../data/initialData';
import { subscribeNovelChapters } from '../services/novelsFirestore';
import { getPageTransition, getSpringTransition } from '../motionConfig';
import { Novel, NovelChapter } from '../types';
import { ArchiveImage } from './ArchiveImage';
import { NovelBlockRenderer } from './NovelBlockRenderer';
import { IosBackButton, IosForwardChevron } from './IosNavIcons';

interface NovelReaderProps {
  novel: Novel;
  onBackToShelf: () => void;
  onOpenStudio?: () => void;
}

export const NovelReader: React.FC<NovelReaderProps> = ({
  novel,
  onBackToShelf,
  onOpenStudio,
}) => {
  const { language, activeAppearance, isOwnerAuthed, ownerUid, hasFirestoreNovels } = useApp();
  const t = COPY[language].novels;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const [chapters, setChapters] = useState<NovelChapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);

  useEffect(() => {
    if (!hasFirestoreNovels && novel.id.startsWith('novel-sample-')) {
      const sampleList = (INITIAL_CHAPTERS[novel.id] || []).filter(
        (ch) => isOwnerAuthed || ch.status === 'published'
      );
      setChapters(sampleList);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsub = subscribeNovelChapters(
      novel.id,
      isOwnerAuthed ? ownerUid : null,
      (list) => {
        const visible = isOwnerAuthed ? list : list.filter((ch) => ch.status === 'published');
        setChapters(visible);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [novel.id, isOwnerAuthed, ownerUid, hasFirestoreNovels]);

  const activeIndex = activeChapterId ? chapters.findIndex((c) => c.id === activeChapterId) : -1;
  const currentChapter = activeIndex >= 0 ? chapters[activeIndex] : null;
  const prevChapter = activeIndex > 0 ? chapters[activeIndex - 1] : null;
  const nextChapter =
    activeIndex >= 0 && activeIndex < chapters.length - 1 ? chapters[activeIndex + 1] : null;

  const selectChapter = (chapterId: string) => {
    setActiveChapterId(chapterId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={fade}
      className="flex flex-col gap-4 pb-32"
    >
      {/* Navigation Bar */}
      <div className="flex items-center justify-between gap-2">
        <IosBackButton
          onClick={currentChapter ? () => setActiveChapterId(null) : onBackToShelf}
          label={currentChapter ? t.backToOverviewBtn : t.backToShelfBtn}
          ariaLabel={currentChapter ? t.backToOverviewBtn : t.backToShelfBtn}
        />

        {isOwnerAuthed && onOpenStudio && (
          <button
            type="button"
            onClick={onOpenStudio}
            className="inline-flex items-center gap-1.5 px-4 min-h-[36px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer ios-pressable"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              edit_note
            </span>
            <span>{t.continueWritingBtn}</span>
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!currentChapter ? (
          <motion.div
            key="novel-overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={fade}
            className="flex flex-col gap-4"
          >
            {/* Cover & Overview Card */}
            <section
              dir={novel.languageDir}
              className="rounded-[26px] ios-glass-card p-5 flex flex-col sm:flex-row gap-5 items-start"
            >
              <div className="w-32 sm:w-40 aspect-[2/3] rounded-[18px] overflow-hidden border border-white/40 dark:border-white/15 bg-light-surface-container dark:bg-dark-surface-container-high shrink-0 shadow-md mx-auto sm:mx-0">
                {novel.coverUrl ? (
                  <ArchiveImage src={novel.coverUrl} alt={novel.title} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center opacity-50">
                    <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
                      menu_book
                    </span>
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 flex flex-col gap-3 w-full">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-label-sm px-2.5 py-0.5 rounded-full ios-glass-pill archive-secondary">
                    {chapters.length} {t.chaptersLabel}
                  </span>
                  <span className="text-label-sm px-2.5 py-0.5 rounded-full ios-glass-pill archive-secondary tabular-nums">
                    {novel.totalWordCount.toLocaleString()} {t.wordsLabel}
                  </span>
                </div>

                <h2 className="archive-heading text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {novel.title}
                </h2>

                {novel.description && (
                  <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {novel.description}
                  </p>
                )}

                {chapters.length > 0 && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => selectChapter(chapters[0].id)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer ios-pressable"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        auto_stories
                      </span>
                      <span>{t.readNovelBtn}</span>
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* Ordered Table of Contents */}
            <section className="rounded-[24px] ios-glass-card p-5 flex flex-col gap-3">
              <h3 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
                {t.tocTitle}
              </h3>

              {loading ? (
                <div className="py-6 text-center text-body-md archive-secondary opacity-70">
                  ...
                </div>
              ) : chapters.length === 0 ? (
                <p className="text-body-md archive-secondary py-4">{t.noPublishedChapters}</p>
              ) : (
                <div className="flex flex-col divide-y divide-white/25 dark:divide-white/10">
                  {chapters.map((ch, idx) => (
                    <motion.button
                      key={ch.id}
                      type="button"
                      whileHover={{ x: novel.languageDir === 'rtl' ? -3 : 3 }}
                      transition={spring}
                      dir={novel.languageDir}
                      onClick={() => selectChapter(ch.id)}
                      className="w-full py-3.5 flex items-center justify-between gap-3 text-start hover:bg-white/20 dark:hover:bg-white/5 px-2 rounded-[12px] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-full ios-glass-pill text-label-sm tabular-nums inline-flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="archive-heading text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                            {ch.title}
                          </span>
                          <span className="text-label-sm archive-secondary tabular-nums">
                            {ch.wordCount.toLocaleString()} {t.wordsLabel}
                            {ch.status === 'draft' ? ` · ${t.chapterHidden}` : ''}
                          </span>
                        </div>
                      </div>
                      <IosForwardChevron dir={novel.languageDir} size={18} />
                    </motion.button>
                  ))}
                </div>
              )}
            </section>
          </motion.div>
        ) : (
          <motion.article
            key={`chapter-${currentChapter.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={fade}
            className="flex flex-col gap-4"
          >
            {/* Chapter Header + Quick Switcher */}
            <div
              dir={novel.languageDir}
              className="rounded-[26px] ios-glass-card p-6 sm:p-8 flex flex-col gap-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/25 dark:border-white/10">
                <div className="flex flex-col gap-0.5">
                  <span className="text-label-sm archive-secondary uppercase tracking-wider">
                    {novel.title} · {t.chapterPrefix} {activeIndex + 1}
                  </span>
                  <h2 className="archive-heading text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    {currentChapter.title}
                  </h2>
                </div>

                <select
                  value={currentChapter.id}
                  onChange={(e) => selectChapter(e.target.value)}
                  aria-label={t.tocTitle}
                  className="px-3 py-1.5 rounded-full ios-glass-input text-label-md text-light-on-surface dark:text-dark-on-surface max-w-[200px]"
                >
                  {chapters.map((ch, idx) => (
                    <option key={ch.id} value={ch.id}>
                      {idx + 1}. {ch.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Prose Canvas */}
              <NovelBlockRenderer
                content={currentChapter.content}
                dir={novel.languageDir}
                textAlign={currentChapter.textAlign}
                lineSpacing={currentChapter.lineSpacing}
              />

              {/* Chapter Footer Metadata */}
              <div className="pt-4 border-t border-white/25 dark:border-white/10 flex items-center justify-between text-label-sm archive-secondary">
                <span className="tabular-nums">
                  {currentChapter.wordCount.toLocaleString()} {t.wordsLabel}
                </span>
                <span className="tabular-nums">
                  {activeIndex + 1} / {chapters.length}
                </span>
              </div>
            </div>

            {/* Ordered Previous / Next Chapter Navigation */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!prevChapter}
                onClick={() => prevChapter && selectChapter(prevChapter.id)}
                className="rounded-[20px] ios-glass-card p-4 flex flex-col items-start gap-1 text-start cursor-pointer disabled:opacity-35 disabled:cursor-default ios-pressable"
              >
                <span className="text-label-sm archive-secondary inline-flex items-center gap-1">
                  <IosForwardChevron size={15} dir="ltr" className="rotate-180 rtl:rotate-0" />
                  {t.prevChapterBtn}
                </span>
                <span className="archive-heading text-label-lg truncate w-full">
                  {prevChapter ? `${activeIndex}. ${prevChapter.title}` : '—'}
                </span>
              </button>

              <button
                type="button"
                disabled={!nextChapter}
                onClick={() => nextChapter && selectChapter(nextChapter.id)}
                className="rounded-[20px] ios-glass-card p-4 flex flex-col items-end gap-1 text-end cursor-pointer disabled:opacity-35 disabled:cursor-default ios-pressable"
              >
                <span className="text-label-sm archive-secondary inline-flex items-center gap-1">
                  {t.nextChapterBtn}
                  <IosForwardChevron size={15} />
                </span>
                <span className="archive-heading text-label-lg truncate w-full">
                  {nextChapter ? `${activeIndex + 2}. ${nextChapter.title}` : '—'}
                </span>
              </button>
            </div>
          </motion.article>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
