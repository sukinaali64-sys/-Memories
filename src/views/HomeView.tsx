import React from 'react';
import { motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { ArchiveImage } from '../components/ArchiveImage';
import { IosForwardChevron, IosNavIconButton } from '../components/IosNavIcons';
import { getSpringTransition } from '../motionConfig';

export const HomeView: React.FC = () => {
  const {
    activeAppearance,
    resolvedAvatarUrl,
    language,
    toggleLanguage,
    toggleTheme,
    photos,
    writings,
    albums,
    navigate,
    setSelectedPhotoId,
    setSelectedWritingId,
  } = useApp();

  const t = COPY[language].home;
  const langBtn = COPY[language].langButton;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);

  const publishedPhotos = photos.filter((p) => p.status === 'published');
  const featuredPhoto = publishedPhotos.find((p) => p.featured) || publishedPhotos[0];
  const recentPhotos = publishedPhotos.filter((p) => p.id !== featuredPhoto?.id).slice(0, 4);
  const recentWritings = writings.filter((w) => w.status === 'published').slice(0, 2);
  const featuredAlbum = albums.find((a) => a.status === 'published');

  const openPhotoInGallery = (photoId: string) => {
    setSelectedPhotoId(photoId);
    navigate('gallery');
  };

  const openWritingInReader = (writingId: string) => {
    setSelectedWritingId(writingId);
    navigate('writings');
  };

  return (
    <div className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto relative">
      {/* Compact Native iOS Glass Top App Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 ios-glass-header">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="archive-heading text-title-md tracking-widest uppercase text-light-on-surface dark:text-dark-on-surface whitespace-nowrap truncate">
            {activeAppearance.appTitle || 'MEMORIES'}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLanguage}
            className="px-3.5 min-h-[36px] rounded-full ios-glass-pill text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer whitespace-nowrap ios-pressable"
          >
            {langBtn}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle appearance"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full ios-glass-pill text-light-on-surface dark:text-dark-on-surface cursor-pointer ios-pressable"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              contrast
            </span>
          </button>
        </div>
      </header>

      {/* Scroll Canvas */}
      <main className="flex-1 px-4 pt-5 pb-32 flex flex-col gap-6">
        {/* Personalized Greeting & Profile Preview */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
          className="rounded-[24px] ios-glass-card p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="w-14 h-14 rounded-full overflow-hidden border border-white/45 dark:border-white/15 shrink-0 bg-light-surface-container dark:bg-dark-surface-container-high cursor-pointer ios-pressable"
                aria-label="Open profile"
              >
                <ArchiveImage src={resolvedAvatarUrl} alt={activeAppearance.displayName} priority />
              </button>
              <div className="flex flex-col min-w-0">
                <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline tabular-nums">
                  {t.date}
                </span>
                <h1 className="text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface truncate">
                  {t.greeting}
                </h1>
              </div>
            </div>
            <IosNavIconButton onClick={() => navigate('profile')} ariaLabel="Open profile">
              <IosForwardChevron size={20} />
            </IosNavIconButton>
          </div>

          <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            {language === 'ar'
              ? `${activeAppearance.displayName} (${activeAppearance.username}) — ${activeAppearance.shortBio}`
              : `${activeAppearance.displayName} (${activeAppearance.username}) — ${activeAppearance.shortBio}`}
          </p>
        </motion.section>

        {/* Featured Memory */}
        {featuredPhoto && (
          <section aria-labelledby="featured-heading" className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2
                id="featured-heading"
                className="text-title-md text-light-on-surface dark:text-dark-on-surface"
              >
                {t.secFeatured}
              </h2>
              <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline tabular-nums">
                {featuredPhoto.date}
              </span>
            </div>
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.985 }}
              transition={spring}
              onClick={() => openPhotoInGallery(featuredPhoto.id)}
              className="w-full text-start rounded-[24px] ios-glass-card overflow-hidden cursor-pointer block"
            >
              <div className="aspect-[16/10] overflow-hidden bg-light-surface-container dark:bg-dark-surface-container-high">
                <ArchiveImage src={featuredPhoto.imageUrl} alt={featuredPhoto.title} priority />
              </div>
              <div className="p-4 flex flex-col gap-1">
                <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                  {featuredPhoto.kicker || `${featuredPhoto.album.toUpperCase()} · 35MM`}
                </span>
                <h3 className="text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {featuredPhoto.title}
                </h3>
                <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {featuredPhoto.description}
                </p>
              </div>
            </motion.button>
          </section>
        )}

        {/* Recent Photos (Horizontal Swipe Strip) */}
        <section aria-labelledby="photos-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2
              id="photos-heading"
              className="text-title-md text-light-on-surface dark:text-dark-on-surface"
            >
              {t.secPhotos}
            </h2>
            <button
              type="button"
              onClick={() => navigate('gallery')}
              className="text-label-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant hover:opacity-80 transition-opacity cursor-pointer"
            >
              {t.seeAll}
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1.5 snap-x no-scrollbar">
            {recentPhotos.map((photo) => (
              <motion.button
                key={photo.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={spring}
                onClick={() => openPhotoInGallery(photo.id)}
                className="snap-start shrink-0 w-40 sm:w-44 text-start rounded-[20px] ios-glass-card overflow-hidden cursor-pointer"
              >
                <div className="aspect-square bg-light-surface-container dark:bg-dark-surface-container-high">
                  <ArchiveImage src={photo.imageUrl} alt={photo.title} />
                </div>
                <div className="p-3 flex flex-col gap-0.5">
                  <span className="archive-heading text-label-lg font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                    {photo.shortTitle}
                  </span>
                  <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline tabular-nums">
                    {photo.date}
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        </section>

        {/* Recent Writings */}
        <section aria-labelledby="writings-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2
              id="writings-heading"
              className="text-title-md text-light-on-surface dark:text-dark-on-surface"
            >
              {t.secWritings}
            </h2>
            <button
              type="button"
              onClick={() => navigate('writings')}
              className="text-label-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant hover:opacity-80 transition-opacity cursor-pointer"
            >
              {t.archive}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recentWritings.map((item) => (
              <motion.button
                key={item.id}
                type="button"
                dir={item.dir}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                transition={spring}
                onClick={() => openWritingInReader(item.id)}
                className={`w-full rounded-[20px] ios-glass-card p-4 flex flex-col gap-1.5 cursor-pointer ${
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
                <h3 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
                  {item.title}
                </h3>
              </motion.button>
            ))}
          </div>
        </section>

        {/* Favorite Music */}
        {featuredAlbum && (
          <section aria-labelledby="music-heading" className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2
                id="music-heading"
                className="text-title-md text-light-on-surface dark:text-dark-on-surface"
              >
                {t.secMusic}
              </h2>
              <button
                type="button"
                onClick={() => navigate('music')}
                className="text-label-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant hover:opacity-80 transition-opacity cursor-pointer"
              >
                {t.open}
              </button>
            </div>
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.985 }}
              transition={spring}
              onClick={() => navigate('music')}
              className="w-full text-start rounded-[20px] ios-glass-card p-3.5 flex items-center gap-3.5 cursor-pointer"
            >
              <ArchiveImage
                src={featuredAlbum.imageUrl}
                alt={featuredAlbum.title}
                className="w-14 h-14 rounded-[14px] object-cover shrink-0 border border-white/35 dark:border-white/15"
              />
              <div className="flex-1 min-w-0 flex flex-col">
                <span className="archive-heading text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                  {featuredAlbum.title}
                </span>
                <span className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {featuredAlbum.artist} · {featuredAlbum.year}
                </span>
              </div>
              <IosForwardChevron size={18} />
            </motion.button>
          </section>
        )}
      </main>
    </div>
  );
};
