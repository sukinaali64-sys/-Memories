import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { PhotoCategory, PhotoEntry, ProfileVisibility, UserPhoto, UserPhotoCategory } from '../types';
import { ArchiveImage } from '../components/ArchiveImage';
import { IosNavIconButton } from '../components/IosNavIcons';
import { getPageTransition, getSpringTransition } from '../motionConfig';
import { validateImageUploadStrict } from '../utils/fileValidation';

interface CombinedGalleryItem {
  id: string;
  title: string;
  shortTitle: string;
  category: PhotoCategory | UserPhotoCategory;
  album: string;
  date: string;
  camera: string;
  description: string;
  imageUrl: string;
  aspect: 'square' | 'portrait';
  userPhoto?: UserPhoto;
}

export const GalleryView: React.FC = () => {
  const {
    language,
    toggleLanguage,
    toggleTheme,
    photos,
    userPhotos,
    selectedPhotoId,
    setSelectedPhotoId,
    activeAppearance,
    isOwnerAuthed,
    isUserAuthed,
    currentUserProfile,
    sitePolicy,
    navigate,
    uploadPersonalPhoto,
    updatePersonalPhoto,
    deletePersonalPhoto,
  } = useApp();

  const t = COPY[language].gallery;
  const ut = COPY[language].userSettings;
  const langBtn = COPY[language].langButton;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const [activeFilter, setActiveFilter] = useState<'all' | PhotoCategory | 'personal'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState<CombinedGalleryItem | null>(null);
  const [lightboxError, setLightboxError] = useState<string | null>(null);

  // Quick member / owner photo upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadCat, setUploadCat] = useState<UserPhotoCategory>('personal');
  const [uploadVis, setUploadVis] = useState<ProfileVisibility>('public');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadToast, setUploadToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (currentUserProfile) {
      setUploadVis(currentUserProfile.defaultContentVisibility);
    }
  }, [currentUserProfile]);

  const combinedPhotos = useMemo<CombinedGalleryItem[]>(() => {
    const archiveItems: CombinedGalleryItem[] = photos
      .filter((p: PhotoEntry) => p.status === 'published')
      .map((p) => ({
        id: p.id,
        title: p.title,
        shortTitle: p.shortTitle,
        category: p.category,
        album: p.album,
        date: p.date,
        camera: p.camera,
        description: p.description,
        imageUrl: p.imageUrl,
        aspect: p.aspect,
      }));

    const memberItems: CombinedGalleryItem[] = userPhotos.map((up) => {
      const dt = new Date(up.createdAtMs || Date.now());
      const dateStr = `${dt.getFullYear()}.${String(dt.getMonth() + 1).padStart(2, '0')}.${String(dt.getDate()).padStart(2, '0')}`;
      return {
        id: up.id,
        title: up.title,
        shortTitle: up.title.slice(0, 22),
        category: up.category,
        album: t.communityTag,
        date: dateStr,
        camera: up.visibility === 'private' ? ut.privateOption : t.communityTag,
        description: up.description || up.title,
        imageUrl: up.imageUrl,
        aspect: 'square',
        userPhoto: up,
      };
    });

    return [...memberItems, ...archiveItems];
  }, [photos, userPhotos, t.communityTag, ut.privateOption]);

  useEffect(() => {
    if (selectedPhotoId) {
      const found = combinedPhotos.find((p) => p.id === selectedPhotoId);
      if (found) setLightboxPhoto(found);
      setSelectedPhotoId(null);
    }
  }, [selectedPhotoId, combinedPhotos, setSelectedPhotoId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxPhoto(null);
        setUploadOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtered = combinedPhotos.filter((item) => {
    const matchesCat =
      activeFilter === 'all'
        ? true
        : activeFilter === 'personal'
        ? Boolean(item.userPhoto)
        : item.category === activeFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.album.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const filterChips: { id: 'all' | PhotoCategory | 'personal'; label: string }[] = [
    { id: 'all', label: t.all },
    { id: 'kyoto', label: t.kyoto },
    { id: 'architecture', label: t.architecture },
    { id: 'stillness', label: t.stillness },
    { id: 'personal', label: t.personal },
  ];

  const canManagePhoto = (item: CombinedGalleryItem) => {
    if (!item.userPhoto) return false;
    return isOwnerAuthed || (Boolean(currentUserProfile) && item.userPhoto.ownerUid === currentUserProfile?.uid);
  };

  const handleOpenUpload = () => {
    if (!isUserAuthed && !isOwnerAuthed) {
      navigate('owner-login');
      return;
    }
    setUploadError(null);
    setUploadOpen(true);
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (
      !isOwnerAuthed &&
      currentUserProfile &&
      currentUserProfile.uploadCount >= sitePolicy.maxFilesPerUser
    ) {
      setUploadError(ut.quotaReachedError);
      return;
    }

    const maxBytes = (isOwnerAuthed ? 15 : sitePolicy.maxUploadSizeMb) * 1024 * 1024;
    const check = await validateImageUploadStrict(file, maxBytes, { language });
    if (!check.ok) {
      setUploadError(check.message);
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      await uploadPersonalPhoto({
        title: uploadTitle.trim() || file.name.replace(/\.[^.]+$/, '') || 'Memory',
        description: uploadDesc.trim(),
        category: uploadCat,
        file,
        visibility: uploadVis,
      });
      setUploadTitle('');
      setUploadDesc('');
      setUploadOpen(false);
      setUploadToast(t.uploadSuccessToast);
      window.setTimeout(() => setUploadToast(null), 3600);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto relative">
      {/* Compact Native iOS Glass Top App Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 ios-glass-header">
        <h1 className="text-title-lg text-light-on-surface dark:text-dark-on-surface">{t.title}</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleOpenUpload}
            className="inline-flex items-center gap-1 px-3.5 min-h-[36px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer whitespace-nowrap ios-pressable"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              add_a_photo
            </span>
            <span>{t.uploadPhotoBtn}</span>
          </button>
          <button
            type="button"
            onClick={toggleLanguage}
            className="px-3.5 min-h-[36px] rounded-full ios-glass-pill text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer whitespace-nowrap ios-pressable"
          >
            {langBtn}
          </button>
          <IosNavIconButton onClick={toggleTheme} ariaLabel="Toggle appearance">
            <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
              contrast
            </span>
          </IosNavIconButton>
        </div>
      </header>

      <main className="flex-1 px-4 pt-4 pb-32 flex flex-col gap-4">
        <AnimatePresence>
          {uploadToast && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={fade}
              className="rounded-[16px] ios-glass-card bg-light-primary/90 dark:bg-dark-primary/90 text-light-on-primary dark:text-dark-on-primary px-4 py-3 text-label-md flex items-center justify-between gap-2"
            >
              <span>{uploadToast}</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                check_circle
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search Bar */}
        <label className="relative flex items-center">
          <span className="sr-only">Search photos</span>
          <span
            className="material-symbols-outlined text-[18px] archive-secondary text-light-on-surface-variant dark:text-dark-outline absolute start-3.5 pointer-events-none z-10"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full ps-10 pe-4 py-2.5 rounded-full ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant"
          />
        </label>

        {/* Horizontal Album Chips */}
        <div
          className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
          role="group"
          aria-label="Album categories"
        >
          {filterChips.map((chip) => {
            const on = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={on}
                onClick={() => setActiveFilter(chip.id)}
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

        {/* 2-Column Mobile / 3-Column Tablet Photo Grid */}
        {filtered.length > 0 ? (
          <section aria-label="Mobile photo grid" className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {filtered.map((item) => (
              <motion.article
                key={item.id}
                whileTap={{ scale: 0.985 }}
                transition={spring}
                className="rounded-[20px] ios-glass-card overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => {
                    setLightboxError(null);
                    setLightboxPhoto(item);
                  }}
                  className="w-full text-start block cursor-pointer"
                >
                  <div
                    className={`relative ${
                      item.aspect === 'portrait' ? 'aspect-[3/4]' : 'aspect-square'
                    } bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden`}
                  >
                    <ArchiveImage src={item.imageUrl} alt={item.title} />
                    {item.userPhoto?.visibility === 'private' && (
                      <span className="absolute top-2 start-2 px-2 py-0.5 rounded-full bg-black/55 text-white text-[10px]">
                        🔒 {ut.privateOption}
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 flex flex-col gap-0.5">
                    <span className="archive-heading text-label-lg font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                      {item.shortTitle}
                    </span>
                    <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline tabular-nums">
                      {item.date}
                    </span>
                  </div>
                </button>
              </motion.article>
            ))}
          </section>
        ) : (
          <div className="rounded-[24px] ios-glass-card p-8 text-center flex flex-col items-center gap-2">
            <span
              className="material-symbols-outlined text-[28px] archive-secondary text-light-on-surface-variant dark:text-dark-outline"
              aria-hidden="true"
            >
              photo_library
            </span>
            <p className="archive-heading text-title-md text-light-on-surface dark:text-dark-on-surface">
              {t.emptyTitle}
            </p>
            <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.emptyDesc}
            </p>
          </div>
        )}
      </main>

      {/* Fluid Spring Lightbox Image Viewer */}
      <AnimatePresence>
        {lightboxPhoto && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={lightboxPhoto.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => setLightboxPhoto(null)}
            className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
              className="rounded-[26px] ios-glass-modal w-full max-w-md overflow-hidden text-light-on-surface dark:text-dark-on-surface"
            >
              <div className="relative bg-charcoal-veil flex items-center justify-center max-h-[55vh]">
                <ArchiveImage
                  src={lightboxPhoto.imageUrl}
                  alt={lightboxPhoto.title}
                  className="max-h-[55vh] w-full object-contain"
                />
                <IosNavIconButton
                  onClick={() => setLightboxPhoto(null)}
                  ariaLabel="Close image viewer"
                  className="absolute top-2 right-2 bg-black/45 rounded-full text-white"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    close
                  </span>
                </IosNavIconButton>
              </div>
              <div className="p-5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline uppercase">
                    {lightboxPhoto.album}
                  </span>
                  <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline tabular-nums">
                    {lightboxPhoto.date}
                  </span>
                </div>
                <h2 className="text-title-lg">{lightboxPhoto.title}</h2>
                <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {lightboxPhoto.description}
                </p>
                {lightboxError && (
                  <p className="text-label-sm text-light-error dark:text-dark-error">
                    {lightboxError}
                  </p>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-white/20 dark:border-white/10">
                  <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                    {lightboxPhoto.camera}
                  </span>
                  {canManagePhoto(lightboxPhoto) && lightboxPhoto.userPhoto && (
                    <div className="flex items-center gap-2">
                      {currentUserProfile?.uid === lightboxPhoto.userPhoto.ownerUid && (
                        <button
                          type="button"
                          onClick={async () => {
                            const up = lightboxPhoto.userPhoto!;
                            const nextVis: ProfileVisibility =
                              up.visibility === 'public' ? 'private' : 'public';
                            setLightboxError(null);
                            try {
                              await updatePersonalPhoto(up.id, { visibility: nextVis });
                              setLightboxPhoto((prev) =>
                                prev && prev.userPhoto
                                  ? { ...prev, userPhoto: { ...prev.userPhoto, visibility: nextVis } }
                                  : prev
                              );
                            } catch (err) {
                              setLightboxError(
                                err instanceof Error ? err.message : 'Unable to update photo.'
                              );
                            }
                          }}
                          className="px-3 py-1 rounded-full ios-glass-pill text-label-sm cursor-pointer"
                        >
                          {lightboxPhoto.userPhoto.visibility === 'public'
                            ? ut.makePrivate
                            : ut.makePublic}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          const target = lightboxPhoto.userPhoto!;
                          setLightboxError(null);
                          try {
                            await deletePersonalPhoto(target);
                            setLightboxPhoto(null);
                          } catch (err) {
                            setLightboxError(
                              err instanceof Error ? err.message : 'Unable to delete photo.'
                            );
                          }
                        }}
                        className="px-3 py-1 rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-label-sm cursor-pointer"
                      >
                        {ut.deleteBtn}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Personal / Member Photo Upload Modal */}
      <AnimatePresence>
        {uploadOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={ut.uploadPhotoTitle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => setUploadOpen(false)}
            className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
              className="rounded-[26px] ios-glass-modal p-5 w-full max-w-md flex flex-col gap-3.5 text-light-on-surface dark:text-dark-on-surface"
            >
              <header className="flex items-center justify-between">
                <h2 className="text-title-lg">{ut.uploadPhotoTitle}</h2>
                <IosNavIconButton onClick={() => setUploadOpen(false)} ariaLabel="Close">
                  <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
                    close
                  </span>
                </IosNavIconButton>
              </header>

              {!isOwnerAuthed && currentUserProfile && (
                <span className="text-label-sm archive-secondary tabular-nums">
                  {ut.quotaLabel}: {currentUserProfile.uploadCount} / {sitePolicy.maxFilesPerUser} (
                  {sitePolicy.maxUploadSizeMb} MB max)
                </span>
              )}

              <input
                type="text"
                maxLength={120}
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder={ut.photoTitlePlaceholder}
                className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
              />
              <input
                type="text"
                maxLength={500}
                value={uploadDesc}
                onChange={(e) => setUploadDesc(e.target.value)}
                placeholder={ut.photoDescPlaceholder}
                className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={uploadCat}
                  onChange={(e) => setUploadCat(e.target.value as UserPhotoCategory)}
                  className="px-3 py-2 rounded-[12px] ios-glass-input text-label-md"
                >
                  <option value="personal">{t.personal}</option>
                  <option value="kyoto">{t.kyoto}</option>
                  <option value="architecture">{t.architecture}</option>
                  <option value="stillness">{t.stillness}</option>
                </select>
                <select
                  value={uploadVis}
                  onChange={(e) =>
                    setUploadVis(e.target.value === 'private' ? 'private' : 'public')
                  }
                  className="px-3 py-2 rounded-[12px] ios-glass-input text-label-md"
                >
                  <option value="public">{ut.publicOption}</option>
                  <option value="private">{ut.privateOption}</option>
                </select>
              </div>

              {uploadError && (
                <p className="text-label-sm text-light-error dark:text-dark-error">{uploadError}</p>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,.jfif"
                onChange={handleFileChosen}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer disabled:opacity-60 ios-pressable"
              >
                {uploading ? ut.photoUploading : ut.photoUploadBtn}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
