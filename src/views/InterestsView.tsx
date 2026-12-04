import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { InterestCategory } from '../types';
import { ArchiveImage } from '../components/ArchiveImage';
import { IosBackButton } from '../components/IosNavIcons';
import { getSpringTransition } from '../motionConfig';

export const InterestsView: React.FC = () => {
  const { language, interests, navigate, activeAppearance } = useApp();
  const t = COPY[language].interests;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);

  const [activeCat, setActiveCat] = useState<'all' | InterestCategory>('all');

  const publishedInterests = interests.filter((item) => item.status === 'published');
  const filtered = publishedInterests.filter(
    (item) => activeCat === 'all' || item.category === activeCat
  );

  const chips: { id: 'all' | InterestCategory; label: string }[] = [
    { id: 'all', label: t.all },
    { id: 'anime', label: t.anime },
    { id: 'books', label: t.books },
    { id: 'games', label: t.games },
    { id: 'hobbies', label: t.hobbies },
  ];

  return (
    <div className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto relative">
      {/* Sub-screen Contextual iOS Glass Top App Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 ios-glass-header">
        <div className="flex items-center gap-1.5">
          <IosBackButton onClick={() => navigate('profile')} ariaLabel="Back to Profile" />
          <h1 className="text-title-lg text-light-on-surface dark:text-dark-on-surface">{t.title}</h1>
        </div>
        <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
          {t.kicker}
        </span>
      </header>

      <main className="flex-1 px-4 pt-4 pb-16 flex flex-col gap-4">
        {/* Category Chips */}
        <div
          className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
          role="group"
          aria-label="Interest categories"
        >
          {chips.map((chip) => {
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

        {/* Visual Moodboard Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((card) => (
            <motion.article
              key={card.id}
              transition={spring}
              className={`rounded-[22px] ios-glass-card overflow-hidden ${
                !card.imageUrl ? 'p-4 flex flex-col gap-1 justify-center' : ''
              }`}
            >
              {card.imageUrl && (
                <div
                  className={`${
                    card.aspect === '16/9' ? 'aspect-[16/9]' : 'aspect-[4/3]'
                  } bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden`}
                >
                  <ArchiveImage src={card.imageUrl} alt={card.title} />
                </div>
              )}
              <div className={card.imageUrl ? 'p-4 flex flex-col gap-1' : 'flex flex-col gap-1'}>
                <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                  {card.kicker}
                </span>
                <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {card.title}
                </h2>
                <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {card.description}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </main>
    </div>
  );
};
