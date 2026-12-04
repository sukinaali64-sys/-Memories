import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { IMAGES } from '../data/initialData';
import { normalizeHex } from '../services/appearanceFirestore';
import { getPageTransition } from '../motionConfig';
import {
  ProfileVisibility,
  UserFontChoice,
  UserPhotoCategory,
  UserProfileTheme,
} from '../types';
import { ArchiveImage } from '../components/ArchiveImage';
import { AccountWallpaperSection } from '../components/AccountWallpaperSection';
import { BlockedUsersSection } from '../components/chat/BlockedUsersSection';
import { ProfileAvatarModal } from '../components/ProfileAvatarModal';
import { IosBackButton } from '../components/IosNavIcons';
import { validateImageUploadStrict } from '../utils/fileValidation';

export const UserSettingsView: React.FC = () => {
  const {
    language,
    activeAppearance,
    isUserAuthed,
    isUserBanned,
    isOwnerAuthed,
    currentUserProfile,
    sitePolicy,
    userPhotos,
    userPosts,
    navigate,
    updateCurrentUserSettings,
    uploadPersonalPhoto,
    updatePersonalPhoto,
    deletePersonalPhoto,
    createPersonalPost,
    updatePersonalPost,
    deletePersonalPost,
  } = useApp();

  const t = COPY[language].userSettings;
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [textColor, setTextColor] = useState('#0B0B0D');
  const [secondaryTextColor, setSecondaryTextColor] = useState('#5F5E64');
  const [useCustomTextColor, setUseCustomTextColor] = useState(false);
  const [fontChoice, setFontChoice] = useState<UserFontChoice>('default');
  const [fontSize, setFontSize] = useState<'14px' | '16px' | '18px'>('16px');
  const [profileTheme, setProfileTheme] = useState<UserProfileTheme>('glass');
  const [profileVisibility, setProfileVisibility] = useState<ProfileVisibility>('public');
  const [defaultContentVisibility, setDefaultContentVisibility] =
    useState<ProfileVisibility>('public');

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);

  // Personal photo upload form
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoDesc, setPhotoDesc] = useState('');
  const [photoCategory, setPhotoCategory] = useState<UserPhotoCategory>('personal');
  const [photoVisibility, setPhotoVisibility] = useState<ProfileVisibility>('public');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Personal post form
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postVisibility, setPostVisibility] = useState<ProfileVisibility>('public');
  const [publishingPost, setPublishingPost] = useState(false);

  useEffect(() => {
    if (!currentUserProfile) return;
    setDisplayName(currentUserProfile.displayName);
    setUsername(currentUserProfile.username);
    setBio(currentUserProfile.bio);
    setTextColor(currentUserProfile.textColor);
    setSecondaryTextColor(currentUserProfile.secondaryTextColor);
    setUseCustomTextColor(currentUserProfile.useCustomTextColor);
    setFontChoice(currentUserProfile.fontChoice);
    setFontSize(currentUserProfile.fontSize);
    setProfileTheme(currentUserProfile.profileTheme);
    setProfileVisibility(currentUserProfile.profileVisibility);
    setDefaultContentVisibility(currentUserProfile.defaultContentVisibility);
    setPhotoVisibility(currentUserProfile.defaultContentVisibility);
    setPostVisibility(currentUserProfile.defaultContentVisibility);
  }, [currentUserProfile]);

  const myPhotos = currentUserProfile
    ? userPhotos.filter((p) => p.ownerUid === currentUserProfile.uid)
    : [];
  const myPosts = currentUserProfile
    ? userPosts.filter((p) => p.ownerUid === currentUserProfile.uid)
    : [];

  if (isOwnerAuthed) {
    return (
      <div className="min-h-screen flex flex-col max-w-2xl mx-auto px-4 py-6 gap-4">
        <header className="flex items-center gap-2">
          <IosBackButton onClick={() => navigate('profile')} ariaLabel="Back to Profile" />
          <h1 className="text-title-lg">{t.title}</h1>
        </header>
        <div className="rounded-[24px] ios-glass-card p-6 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
            verified_user
          </span>
          <p className="text-body-md archive-secondary">
            {language === 'ar'
              ? 'أنتِ مسجلة حالياً بحساب المالكة. يمكنك تعديل الإعدادات العامة من صفحة إعدادات الموقع أو لوحة التحكم.'
              : 'You are signed in as the site Owner. Manage global appearance from Site Settings or the Owner Dashboard.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('settings')}
            className="px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer ios-pressable"
          >
            {COPY[language].settings.title}
          </button>
        </div>
      </div>
    );
  }

  if (!isUserAuthed || !currentUserProfile) {
    return (
      <div className="min-h-screen flex flex-col max-w-2xl mx-auto px-4 py-6 gap-4">
        <header className="flex items-center gap-2">
          <IosBackButton onClick={() => navigate('profile')} ariaLabel="Back to Profile" />
          <h1 className="text-title-lg">{t.title}</h1>
        </header>
        <div className="rounded-[24px] ios-glass-card p-6 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
            {isUserBanned ? 'block' : 'account_circle'}
          </span>
          <p className="text-body-md archive-secondary">
            {isUserBanned ? t.suspendedMsg : t.signInRequired}
          </p>
          <button
            type="button"
            onClick={() => navigate('owner-login')}
            className="px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer ios-pressable"
          >
            {COPY[language].auth.continueGoogle}
          </button>
        </div>
      </div>
    );
  }

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3400);
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorBanner(null);
    try {
      await updateCurrentUserSettings({
        displayName: displayName.trim() || currentUserProfile.displayName,
        username: username.trim() || currentUserProfile.username,
        bio: bio.trim(),
        textColor: normalizeHex(textColor, '#0B0B0D'),
        secondaryTextColor: normalizeHex(secondaryTextColor, '#5F5E64'),
        useCustomTextColor: sitePolicy.allowUserTextColor ? useCustomTextColor : false,
        fontChoice: sitePolicy.allowUserFontChoice ? fontChoice : 'default',
        fontSize: sitePolicy.allowUserFontChoice ? fontSize : '16px',
        profileTheme: sitePolicy.allowUserProfileTheme ? profileTheme : 'glass',
        profileVisibility,
        defaultContentVisibility,
      });
      showToast(t.savedToast);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (currentUserProfile.uploadCount >= sitePolicy.maxFilesPerUser) {
      setErrorBanner(t.quotaReachedError);
      return;
    }

    const maxBytes = sitePolicy.maxUploadSizeMb * 1024 * 1024;
    const check = await validateImageUploadStrict(file, maxBytes, { language });
    if (!check.ok) {
      setErrorBanner(check.message);
      return;
    }

    setUploadingPhoto(true);
    setErrorBanner(null);
    try {
      await uploadPersonalPhoto({
        title: photoTitle.trim() || file.name.replace(/\.[^.]+$/, '') || 'Memory',
        description: photoDesc.trim(),
        category: photoCategory,
        file,
        visibility: photoVisibility,
      });
      setPhotoTitle('');
      setPhotoDesc('');
      showToast(t.photoUploadSuccess);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postBody.trim()) return;
    setPublishingPost(true);
    setErrorBanner(null);
    try {
      await createPersonalPost({
        title: postTitle.trim(),
        body: postBody.trim(),
        visibility: postVisibility,
      });
      setPostTitle('');
      setPostBody('');
      showToast(t.savedToast);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to publish post.');
    } finally {
      setPublishingPost(false);
    }
  };

  const previewThemeClass =
    profileTheme === 'obsidian'
      ? 'bg-charcoal-veil/85 text-silver-sheen border-white/15'
      : profileTheme === 'frost'
      ? 'bg-white/80 text-light-on-surface border-white/60'
      : 'ios-glass-card';

  const previewFontFamily =
    fontChoice === 'default' ? undefined : `"${fontChoice}", sans-serif`;

  return (
    <div className="min-h-screen flex flex-col max-w-2xl mx-auto relative">
      {/* Minimalist Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 ios-glass-header">
        <div className="flex items-center gap-2 min-w-0">
          <IosBackButton onClick={() => navigate('profile')} ariaLabel="Back to Profile" />
          <h1 className="text-title-lg truncate text-light-on-surface dark:text-dark-on-surface">
            {t.title}
          </h1>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-4 min-h-[36px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer disabled:opacity-60 ios-pressable shrink-0"
        >
          {saving ? t.saving : t.save}
        </button>
      </header>

      <main className="flex-1 px-4 pt-4 pb-20 flex flex-col gap-5">
        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={fade}
              className="rounded-[16px] ios-glass-card bg-light-primary/90 dark:bg-dark-primary/90 text-light-on-primary dark:text-dark-on-primary px-4 py-3 text-label-md flex items-center justify-between gap-2"
            >
              <span>{toast}</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                check_circle
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {errorBanner && (
          <div className="rounded-[16px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-4 py-3 text-label-md">
            {errorBanner}
          </div>
        )}

        {/* Scoped Live Profile Card Preview */}
        <section className="flex flex-col gap-2">
          <span className="text-label-sm archive-secondary px-1">{t.previewTitle}</span>
          <div
            style={{ fontFamily: previewFontFamily }}
            className={`rounded-[24px] border p-4 flex items-center gap-3.5 ${previewThemeClass}`}
          >
            <div className="w-14 h-14 rounded-full overflow-hidden border border-white/40 shrink-0">
              <ArchiveImage
                src={currentUserProfile.avatarUrl || IMAGES.profilePortrait}
                alt={displayName}
              />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span
                style={{
                  color:
                    useCustomTextColor && sitePolicy.allowUserTextColor
                      ? normalizeHex(textColor, '#0B0B0D')
                      : undefined,
                }}
                className="text-title-md font-medium truncate"
              >
                {displayName || 'Member'}
              </span>
              <span
                style={{
                  color:
                    useCustomTextColor && sitePolicy.allowUserTextColor
                      ? normalizeHex(secondaryTextColor, '#5F5E64')
                      : undefined,
                }}
                className="text-label-sm opacity-80 truncate"
              >
                {username} ·{' '}
                {profileVisibility === 'private' ? t.privateOption : t.publicOption}
              </span>
              {bio && (
                <p
                  style={{
                    fontSize,
                    color:
                      useCustomTextColor && sitePolicy.allowUserTextColor
                        ? normalizeHex(secondaryTextColor, '#5F5E64')
                        : undefined,
                  }}
                  className="mt-1 line-clamp-2 opacity-90"
                >
                  {bio}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Personal Profile Picture */}
        <section className="flex flex-col gap-2">
          <h2 className="text-label-md text-light-on-surface-variant dark:text-dark-outline px-1">
            {t.avatarSection}
          </h2>
          <div className="rounded-[22px] ios-glass-card p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-full overflow-hidden border border-white/40 shrink-0">
                <ArchiveImage
                  src={currentUserProfile.avatarUrl || IMAGES.profilePortrait}
                  alt={currentUserProfile.displayName}
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-title-md truncate">{currentUserProfile.displayName}</span>
                <span className="text-label-sm archive-secondary">
                  {sitePolicy.allowUserAvatarUpload ? t.avatarSubtitle : t.avatarLockedByOwner}
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={!sitePolicy.allowUserAvatarUpload}
              onClick={() => setAvatarModalOpen(true)}
              className="px-4 min-h-[36px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md shrink-0 cursor-pointer disabled:opacity-45 ios-pressable"
            >
              {t.changeAvatarBtn}
            </button>
          </div>
        </section>

        {/* Personal Identity */}
        <section className="flex flex-col gap-2">
          <h2 className="text-label-md text-light-on-surface-variant dark:text-dark-outline px-1">
            {t.identitySection}
          </h2>
          <div className="rounded-[22px] ios-glass-card p-4 flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-label-md">{t.displayName}</span>
              <input
                type="text"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-md">{t.username}</span>
              <input
                type="text"
                maxLength={60}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-md">{t.bio}</span>
              <textarea
                rows={2}
                maxLength={300}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
              />
            </label>
          </div>
        </section>

        {/* Personal Scoped Customization (governed by Owner policy) */}
        <section className="flex flex-col gap-2">
          <h2 className="text-label-md text-light-on-surface-variant dark:text-dark-outline px-1">
            {t.customizationSection}
          </h2>
          <div className="rounded-[22px] ios-glass-card p-4 flex flex-col gap-4">
            {/* Profile Card Theme */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-label-md">{t.profileThemeLabel}</span>
                {!sitePolicy.allowUserProfileTheme && (
                  <span className="text-[11px] text-light-error dark:text-dark-error">
                    {t.lockedByOwner}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'glass', label: t.themeGlass },
                    { id: 'frost', label: t.themeFrost },
                    { id: 'obsidian', label: t.themeObsidian },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!sitePolicy.allowUserProfileTheme}
                    onClick={() => setProfileTheme(opt.id)}
                    className={`py-2 rounded-[12px] text-label-md cursor-pointer disabled:opacity-45 ios-pressable ${
                      profileTheme === opt.id
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'ios-glass-pill'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Personal Text Color */}
            <div className="flex flex-col gap-2">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-label-md">{t.useCustomColors}</span>
                <input
                  type="checkbox"
                  disabled={!sitePolicy.allowUserTextColor}
                  checked={useCustomTextColor && sitePolicy.allowUserTextColor}
                  onChange={(e) => setUseCustomTextColor(e.target.checked)}
                  className="w-4 h-4 accent-light-primary dark:accent-dark-primary"
                />
              </label>
              {!sitePolicy.allowUserTextColor && (
                <span className="text-[11px] text-light-error dark:text-dark-error">
                  {t.lockedByOwner}
                </span>
              )}
              {useCustomTextColor && sitePolicy.allowUserTextColor && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[14px] ios-glass-pill p-2.5 flex items-center gap-2">
                    <input
                      type="color"
                      value={normalizeHex(textColor, '#0B0B0D')}
                      onChange={(e) => setTextColor(e.target.value.toUpperCase())}
                      aria-label={t.headingColor}
                      className="w-8 h-8 rounded-[8px] border-0 bg-transparent cursor-pointer shrink-0"
                    />
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-[11px] archive-secondary truncate">
                        {t.headingColor}
                      </span>
                      <input
                        type="text"
                        maxLength={7}
                        value={textColor}
                        onChange={(e) => setTextColor(e.target.value.toUpperCase())}
                        dir="ltr"
                        className="w-full bg-transparent text-label-sm font-mono uppercase outline-none"
                      />
                    </div>
                  </div>
                  <div className="rounded-[14px] ios-glass-pill p-2.5 flex items-center gap-2">
                    <input
                      type="color"
                      value={normalizeHex(secondaryTextColor, '#5F5E64')}
                      onChange={(e) => setSecondaryTextColor(e.target.value.toUpperCase())}
                      aria-label={t.secondaryColor}
                      className="w-8 h-8 rounded-[8px] border-0 bg-transparent cursor-pointer shrink-0"
                    />
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-[11px] archive-secondary truncate">
                        {t.secondaryColor}
                      </span>
                      <input
                        type="text"
                        maxLength={7}
                        value={secondaryTextColor}
                        onChange={(e) => setSecondaryTextColor(e.target.value.toUpperCase())}
                        dir="ltr"
                        className="w-full bg-transparent text-label-sm font-mono uppercase outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Personal Font & Size */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-label-md">{t.fontFamilyLabel}</span>
                <select
                  disabled={!sitePolicy.allowUserFontChoice}
                  value={fontChoice}
                  onChange={(e) => setFontChoice(e.target.value as UserFontChoice)}
                  className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md disabled:opacity-45"
                >
                  <option value="default">{t.fontDefault}</option>
                  <option value="Inter">Inter</option>
                  <option value="DM Sans">DM Sans</option>
                  <option value="IBM Plex Sans Arabic">IBM Plex Sans Arabic</option>
                  <option value="Noto Sans Arabic">Noto Sans Arabic</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-label-md">{t.fontSizeLabel}</span>
                <select
                  disabled={!sitePolicy.allowUserFontChoice}
                  value={fontSize}
                  onChange={(e) => setFontSize(e.target.value as '14px' | '16px' | '18px')}
                  className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md disabled:opacity-45"
                >
                  <option value="14px">14px</option>
                  <option value="16px">16px</option>
                  <option value="18px">18px</option>
                </select>
              </label>
            </div>
            {!sitePolicy.allowUserFontChoice && (
              <span className="text-[11px] text-light-error dark:text-dark-error">
                {t.lockedByOwner}
              </span>
            )}
          </div>
        </section>

        {/* Isolated Personal Account Background */}
        <AccountWallpaperSection />

        {/* Blocked Users Management */}
        <BlockedUsersSection />

        {/* Privacy Settings */}
        <section className="flex flex-col gap-2">
          <h2 className="text-label-md text-light-on-surface-variant dark:text-dark-outline px-1">
            {t.privacySection}
          </h2>
          <div className="rounded-[22px] ios-glass-card p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-label-md">{t.profileVisibilityLabel}</span>
              <select
                value={profileVisibility}
                onChange={(e) =>
                  setProfileVisibility(e.target.value === 'private' ? 'private' : 'public')
                }
                className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
              >
                <option value="public">{t.publicOption}</option>
                <option value="private">{t.privateOption}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-md">{t.defaultContentVisibilityLabel}</span>
              <select
                value={defaultContentVisibility}
                onChange={(e) =>
                  setDefaultContentVisibility(e.target.value === 'private' ? 'private' : 'public')
                }
                className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
              >
                <option value="public">{t.publicOption}</option>
                <option value="private">{t.privateOption}</option>
              </select>
            </label>
          </div>
        </section>

        {/* Personal Photos & Writings Manager */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="text-label-md text-light-on-surface-variant dark:text-dark-outline">
              {t.contentSection}
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-label-sm archive-secondary tabular-nums">
                {t.quotaLabel}: {currentUserProfile.uploadCount} / {sitePolicy.maxFilesPerUser} (max{' '}
                {sitePolicy.maxUploadSizeMb} MB)
              </span>
              <button
                type="button"
                onClick={() => navigate('media-manager')}
                className="px-3 py-1 rounded-full ios-glass-pill text-label-sm cursor-pointer ios-pressable"
              >
                {COPY[language].mediaManager.title}
              </button>
            </div>
          </div>

          {/* Upload Personal Photo */}
          <div className="rounded-[22px] ios-glass-card p-4 flex flex-col gap-3">
            <h3 className="text-title-md">{t.uploadPhotoTitle}</h3>
            <input
              type="text"
              maxLength={120}
              value={photoTitle}
              onChange={(e) => setPhotoTitle(e.target.value)}
              placeholder={t.photoTitlePlaceholder}
              className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
            />
            <input
              type="text"
              maxLength={500}
              value={photoDesc}
              onChange={(e) => setPhotoDesc(e.target.value)}
              placeholder={t.photoDescPlaceholder}
              className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={photoCategory}
                onChange={(e) => setPhotoCategory(e.target.value as UserPhotoCategory)}
                className="px-3 py-2 rounded-[12px] ios-glass-input text-label-md"
              >
                <option value="personal">Personal</option>
                <option value="kyoto">Kyoto</option>
                <option value="architecture">Architecture</option>
                <option value="stillness">Stillness</option>
              </select>
              <select
                value={photoVisibility}
                onChange={(e) =>
                  setPhotoVisibility(e.target.value === 'private' ? 'private' : 'public')
                }
                className="px-3 py-2 rounded-[12px] ios-glass-input text-label-md"
              >
                <option value="public">{t.publicOption}</option>
                <option value="private">{t.privateOption}</option>
              </select>
            </div>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,.jfif"
              onChange={handlePhotoFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingPhoto || currentUserProfile.uploadCount >= sitePolicy.maxFilesPerUser}
              onClick={() => photoInputRef.current?.click()}
              className="w-full py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer disabled:opacity-50 ios-pressable"
            >
              {uploadingPhoto ? t.photoUploading : t.photoUploadBtn}
            </button>

            {/* User's Uploaded Photos List */}
            <div className="pt-2 border-t border-white/25 dark:border-white/10 flex flex-col gap-2">
              <span className="text-label-sm archive-secondary">
                {t.myPhotosLabel} ({myPhotos.length})
              </span>
              {myPhotos.length === 0 ? (
                <p className="text-body-md archive-secondary opacity-75">{t.noPhotosYet}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {myPhotos.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-[16px] ios-glass-pill p-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ArchiveImage
                          src={p.imageUrl}
                          alt={p.title}
                          className="w-12 h-12 rounded-[10px] object-cover shrink-0"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="text-label-lg truncate">{p.title}</span>
                          <span className="text-[11px] archive-secondary">
                            {p.visibility === 'private' ? t.privateOption : t.publicOption}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            setErrorBanner(null);
                            try {
                              await updatePersonalPhoto(p.id, {
                                visibility: p.visibility === 'public' ? 'private' : 'public',
                              });
                            } catch (err) {
                              setErrorBanner(
                                err instanceof Error ? err.message : 'Unable to update photo.'
                              );
                            }
                          }}
                          className="px-2.5 py-1 rounded-full ios-glass-pill text-[11px] cursor-pointer"
                        >
                          {p.visibility === 'public' ? t.makePrivate : t.makePublic}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            setErrorBanner(null);
                            try {
                              await deletePersonalPhoto(p);
                            } catch (err) {
                              setErrorBanner(
                                err instanceof Error ? err.message : 'Unable to delete photo.'
                              );
                            }
                          }}
                          className="px-2.5 py-1 rounded-full text-[11px] text-light-error dark:text-dark-error cursor-pointer"
                        >
                          {t.deleteBtn}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Publish Personal Writing / Post */}
          <form
            onSubmit={handlePublishPost}
            className="rounded-[22px] ios-glass-card p-4 flex flex-col gap-3"
          >
            <h3 className="text-title-md">{t.newPostTitle}</h3>
            <input
              type="text"
              required
              maxLength={160}
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder={t.postTitlePlaceholder}
              className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
            />
            <textarea
              rows={3}
              required
              maxLength={20000}
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              placeholder={t.postBodyPlaceholder}
              className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
            />
            <div className="flex items-center justify-between gap-2">
              <select
                value={postVisibility}
                onChange={(e) =>
                  setPostVisibility(e.target.value === 'private' ? 'private' : 'public')
                }
                className="px-3 py-2 rounded-[12px] ios-glass-input text-label-md"
              >
                <option value="public">{t.publicOption}</option>
                <option value="private">{t.privateOption}</option>
              </select>
              <button
                type="submit"
                disabled={publishingPost}
                className="px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer disabled:opacity-50 ios-pressable"
              >
                {t.publishPostBtn}
              </button>
            </div>

            <div className="pt-2 border-t border-white/25 dark:border-white/10 flex flex-col gap-2">
              <span className="text-label-sm archive-secondary">
                {t.myPostsLabel} ({myPosts.length})
              </span>
              {myPosts.length === 0 ? (
                <p className="text-body-md archive-secondary opacity-75">{t.noPostsYet}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {myPosts.map((post) => (
                    <div
                      key={post.id}
                      dir={post.dir}
                      className="rounded-[16px] ios-glass-pill p-3 flex items-start justify-between gap-2.5"
                    >
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-label-lg truncate">{post.title}</span>
                        <span className="text-[11px] archive-secondary">
                          {post.visibility === 'private' ? t.privateOption : t.publicOption}
                        </span>
                        <p className="text-body-md archive-secondary line-clamp-2 mt-1">
                          {post.body}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            setErrorBanner(null);
                            try {
                              await updatePersonalPost(post.id, {
                                visibility: post.visibility === 'public' ? 'private' : 'public',
                              });
                            } catch (err) {
                              setErrorBanner(
                                err instanceof Error ? err.message : 'Unable to update post.'
                              );
                            }
                          }}
                          className="px-2.5 py-1 rounded-full ios-glass-pill text-[11px] cursor-pointer"
                        >
                          {post.visibility === 'public' ? t.makePrivate : t.makePublic}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            setErrorBanner(null);
                            try {
                              await deletePersonalPost(post.id);
                            } catch (err) {
                              setErrorBanner(
                                err instanceof Error ? err.message : 'Unable to delete post.'
                              );
                            }
                          }}
                          className="px-2.5 py-1 rounded-full text-[11px] text-light-error dark:text-dark-error cursor-pointer"
                        >
                          {t.deleteBtn}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </form>
        </section>
      </main>

      <ProfileAvatarModal
        open={avatarModalOpen}
        onClose={() => setAvatarModalOpen(false)}
        scope="user"
        onSaved={(kind) =>
          showToast(
            kind === 'reset'
              ? COPY[language].avatarModal.resetToast
              : COPY[language].avatarModal.savedToast
          )
        }
      />
    </div>
  );
};
