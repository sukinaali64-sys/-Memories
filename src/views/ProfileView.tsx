import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { IMAGES } from '../data/initialData';
import { ArchiveImage } from '../components/ArchiveImage';
import { ProfileAvatarModal } from '../components/ProfileAvatarModal';
import { IosForwardChevron, IosNavIconButton } from '../components/IosNavIcons';
import { getSpringTransition } from '../motionConfig';
import { RouteId, UserProfile } from '../types';

export const ProfileView: React.FC = () => {
  const {
    activeAppearance,
    resolvedAvatarUrl,
    language,
    photos,
    writings,
    interests,
    navigate,
    isOwnerAuthed,
    isUserAuthed,
    isUserBanned,
    currentUserProfile,
    userPhotos,
    userPosts,
    sitePolicy,
    authError,
    signInWithGoogle,
    signOutAccount,
  } = useApp();

  const t = COPY[language].profile;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarToast, setAvatarToast] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const handleQuickGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  // Counts: show member's own collection stats if signed in as member, else Owner archive stats
  const myPhotoCount = currentUserProfile
    ? userPhotos.filter((p) => p.ownerUid === currentUserProfile.uid).length
    : 0;
  const myPostCount = currentUserProfile
    ? userPosts.filter((p) => p.ownerUid === currentUserProfile.uid).length
    : 0;

  const photoCount = String(
    isUserAuthed ? myPhotoCount : photos.filter((p) => p.status === 'published').length
  ).padStart(2, '0');
  const writingCount = String(
    isUserAuthed ? myPostCount : writings.filter((w) => w.status === 'published').length
  ).padStart(2, '0');
  const boardCount = String(interests.filter((i) => i.status === 'published').length).padStart(2, '0');

  // Role-based destinations list
  const destinations: {
    route: RouteId;
    icon: string;
    title: string;
    subtitle: string;
  }[] = [
    {
      route: 'interests',
      icon: 'interests',
      title: t.interestsTitle,
      subtitle: t.interestsSub,
    },
    ...(isUserAuthed
      ? [
          {
            route: 'messages' as RouteId,
            icon: 'forum',
            title: t.messagesTitle,
            subtitle: t.messagesSub,
          },
          {
            route: 'media-manager' as RouteId,
            icon: 'perm_media',
            title: t.mediaManagerTitle,
            subtitle: t.mediaManagerSub,
          },
          {
            route: 'user-settings' as RouteId,
            icon: 'tune',
            title: t.userSettingsTitle,
            subtitle: t.userSettingsSub,
          },
          {
            route: 'owner-login' as RouteId,
            icon: 'account_circle',
            title: t.loginTitle,
            subtitle: t.loginUserSub,
          },
        ]
      : isOwnerAuthed
      ? [
          {
            route: 'messages' as RouteId,
            icon: 'forum',
            title: t.messagesTitle,
            subtitle: t.messagesSub,
          },
          {
            route: 'media-manager' as RouteId,
            icon: 'perm_media',
            title: t.mediaManagerTitle,
            subtitle: t.mediaManagerSub,
          },
          {
            route: 'settings' as RouteId,
            icon: 'tune',
            title: t.settingsTitle,
            subtitle: t.settingsSub,
          },
          {
            route: 'owner-admin' as RouteId,
            icon: 'admin_panel_settings',
            title: t.dashboardTitle,
            subtitle: t.dashboardSub,
          },
          {
            route: 'owner-login' as RouteId,
            icon: 'verified_user',
            title: t.loginTitle,
            subtitle: t.loginUserSub,
          },
        ]
      : [
          {
            route: 'owner-login' as RouteId,
            icon: 'login',
            title: t.loginTitle,
            subtitle: t.loginSub,
          },
          {
            route: 'settings' as RouteId,
            icon: 'palette',
            title: t.settingsTitle,
            subtitle: t.settingsSub,
          },
          {
            route: 'owner-admin' as RouteId,
            icon: 'lock',
            title: t.dashboardTitle,
            subtitle: t.dashboardSub,
          },
        ]),
  ];

  // Scoped styling helper for a member's own profile card
  const getScopedCardStyle = (profile: UserProfile) => {
    const themeClass =
      sitePolicy.allowUserProfileTheme && profile.profileTheme === 'obsidian'
        ? 'bg-charcoal-veil/85 text-silver-sheen border-white/15'
        : sitePolicy.allowUserProfileTheme && profile.profileTheme === 'frost'
        ? 'bg-white/80 text-light-on-surface border-white/60'
        : 'ios-glass-card';

    const fontFamily =
      sitePolicy.allowUserFontChoice && profile.fontChoice !== 'default'
        ? `"${profile.fontChoice}", sans-serif`
        : undefined;

    const headingColor =
      sitePolicy.allowUserTextColor && profile.useCustomTextColor ? profile.textColor : undefined;
    const secondaryColor =
      sitePolicy.allowUserTextColor && profile.useCustomTextColor
        ? profile.secondaryTextColor
        : undefined;
    const fontSize = sitePolicy.allowUserFontChoice ? profile.fontSize : undefined;

    return { themeClass, fontFamily, headingColor, secondaryColor, fontSize };
  };

  const memberScoped =
    isUserAuthed && currentUserProfile ? getScopedCardStyle(currentUserProfile) : null;

  return (
    <div className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto relative">
      {/* Compact Native iOS Glass Top App Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 ios-glass-header">
        <h1 className="text-title-lg text-light-on-surface dark:text-dark-on-surface">{t.title}</h1>
        <div className="flex items-center gap-1">
          <IosNavIconButton
            onClick={() =>
              navigate(isOwnerAuthed ? 'settings' : isUserAuthed ? 'user-settings' : 'owner-login')
            }
            ariaLabel={isUserAuthed ? t.userSettingsTitle : t.settingsTitle}
          >
            <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
              {isOwnerAuthed ? 'settings' : isUserAuthed ? 'tune' : 'login'}
            </span>
          </IosNavIconButton>
        </div>
      </header>

      <main className="flex-1 px-4 pt-5 pb-32 flex flex-col gap-6">
        {avatarToast && (
          <div
            role="status"
            className="rounded-[16px] ios-glass-card bg-light-primary/90 dark:bg-dark-primary/90 text-light-on-primary dark:text-dark-on-primary px-4 py-3 text-label-md flex items-center justify-between gap-2"
          >
            <span>{avatarToast}</span>
            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
              check_circle
            </span>
          </div>
        )}

        {/* Suspended Member Alert Banner */}
        {isUserBanned && (
          <div className="rounded-[22px] ios-glass-card border-light-error/45 dark:border-dark-error/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span
                className="material-symbols-outlined text-[20px] text-light-error dark:text-dark-error shrink-0 mt-0.5"
                aria-hidden="true"
              >
                block
              </span>
              <span className="text-body-md text-light-error dark:text-dark-error">
                {t.suspendedBanner}
              </span>
            </div>
            <button
              type="button"
              onClick={() => signOutAccount()}
              className="px-4 py-2 rounded-full ios-glass-pill text-label-md shrink-0 cursor-pointer ios-pressable"
            >
              {t.signOut}
            </button>
          </div>
        )}

        {/* Active Identity Glass Card (Scoped to Signed-in Member OR Owner Showcase) */}
        {isUserAuthed && currentUserProfile && memberScoped ? (
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring}
            style={{ fontFamily: memberScoped.fontFamily }}
            className={`rounded-[24px] border p-5 flex flex-col items-center text-center gap-3 ${memberScoped.themeClass}`}
          >
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full ios-glass-pill text-[11px] font-medium">
                {t.memberBadge}
              </span>
              <span className="px-2.5 py-0.5 rounded-full ios-glass-pill text-[11px] opacity-80">
                {currentUserProfile.profileVisibility === 'private'
                  ? t.privateBadge
                  : t.publicBadge}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                sitePolicy.allowUserAvatarUpload
                  ? setAvatarModalOpen(true)
                  : navigate('user-settings')
              }
              aria-label={t.changeAvatarBtn}
              className="relative group cursor-pointer ios-pressable"
            >
              <div className="w-24 h-24 rounded-full overflow-hidden border border-white/45 dark:border-white/15 bg-light-surface-container dark:bg-dark-surface-container-high shadow-sm">
                <ArchiveImage
                  src={currentUserProfile.avatarUrl || IMAGES.profilePortrait}
                  alt={currentUserProfile.displayName}
                />
              </div>
              {sitePolicy.allowUserAvatarUpload && (
                <span className="absolute bottom-0 end-0 w-8 h-8 rounded-full ios-glass-pill border border-white/60 dark:border-white/20 flex items-center justify-center shadow-sm">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    photo_camera
                  </span>
                </span>
              )}
            </button>

            <div className="flex flex-col gap-0.5">
              <h2
                style={{ color: memberScoped.headingColor }}
                className="text-headline-md"
              >
                {currentUserProfile.displayName}
              </h2>
              <span
                style={{ color: memberScoped.secondaryColor }}
                className="text-label-sm opacity-75"
              >
                {currentUserProfile.username}
              </span>
            </div>

            {currentUserProfile.bio && (
              <p
                style={{
                  color: memberScoped.secondaryColor,
                  fontSize: memberScoped.fontSize,
                }}
                className="max-w-prose opacity-90"
              >
                {currentUserProfile.bio}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate('user-settings')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer ios-pressable"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  tune
                </span>
                <span>{t.userSettingsTitle}</span>
              </button>
              <button
                type="button"
                onClick={() => signOutAccount()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full ios-glass-pill text-label-md cursor-pointer ios-pressable"
              >
                <span>{t.signOut}</span>
              </button>
            </div>
          </motion.section>
        ) : (
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring}
            className="rounded-[24px] ios-glass-card p-5 flex flex-col items-center text-center gap-3"
          >
            {isOwnerAuthed && (
              <span className="px-3 py-0.5 rounded-full ios-glass-pill text-[11px] font-medium">
                {t.ownerBadge}
              </span>
            )}
            <button
              type="button"
              onClick={() => (isOwnerAuthed ? setAvatarModalOpen(true) : navigate('owner-login'))}
              aria-label={t.changeAvatarBtn}
              className="relative group cursor-pointer ios-pressable"
            >
              <div className="w-24 h-24 rounded-full overflow-hidden border border-white/45 dark:border-white/15 bg-light-surface-container dark:bg-dark-surface-container-high shadow-sm">
                <ArchiveImage src={resolvedAvatarUrl} alt={activeAppearance.displayName} />
              </div>
              {isOwnerAuthed && (
                <span className="absolute bottom-0 end-0 w-8 h-8 rounded-full ios-glass-pill border border-white/60 dark:border-white/20 flex items-center justify-center shadow-sm text-light-on-surface dark:text-dark-on-surface">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    photo_camera
                  </span>
                </span>
              )}
            </button>
            <div className="flex flex-col gap-0.5">
              <h2 className="text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {activeAppearance.displayName}
              </h2>
              <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                {activeAppearance.username} · {activeAppearance.location}
              </span>
            </div>
            <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
              {activeAppearance.bio}
            </p>

            {isOwnerAuthed ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setAvatarModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full ios-glass-pill text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer ios-pressable"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    add_a_photo
                  </span>
                  <span>{t.changeAvatarBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => signOutAccount()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full ios-glass-pill text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer ios-pressable"
                >
                  <span>{t.signOut}</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 w-full">
                {authError && (
                  <p className="text-label-sm text-light-error dark:text-dark-error max-w-xs">
                    {authError}
                  </p>
                )}
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleQuickGoogleSignIn}
                  className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer disabled:opacity-60 ios-pressable shadow-sm"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
                    />
                  </svg>
                  <span>{t.continueGoogle}</span>
                </button>
              </div>
            )}
          </motion.section>
        )}

        {/* Personal Collections Summary */}
        <section className="flex flex-col gap-2.5">
          <h3 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
            {t.collections}
          </h3>
          <div className="grid grid-cols-3 gap-2.5">
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              transition={spring}
              onClick={() => navigate('gallery')}
              className="rounded-[20px] ios-glass-card p-3.5 text-center flex flex-col gap-0.5 cursor-pointer"
            >
              <span className="archive-heading text-headline-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {photoCount}
              </span>
              <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                {t.photos}
              </span>
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              transition={spring}
              onClick={() => navigate('writings')}
              className="rounded-[20px] ios-glass-card p-3.5 text-center flex flex-col gap-0.5 cursor-pointer"
            >
              <span className="archive-heading text-headline-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {writingCount}
              </span>
              <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                {t.writings}
              </span>
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              transition={spring}
              onClick={() => navigate('interests')}
              className="rounded-[20px] ios-glass-card p-3.5 text-center flex flex-col gap-0.5 cursor-pointer"
            >
              <span className="archive-heading text-headline-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {boardCount}
              </span>
              <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                {t.boards}
              </span>
            </motion.button>
          </div>
        </section>

        {/* Role-Scoped Profile Area Destinations */}
        <section className="flex flex-col gap-2.5">
          <h3 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
            {t.spaces}
          </h3>
          <div className="rounded-[24px] ios-glass-card divide-y divide-white/25 dark:divide-white/10 overflow-hidden">
            {destinations.map((dest) => (
              <button
                key={dest.route}
                type="button"
                onClick={() => navigate(dest.route)}
                className="w-full text-start p-4 flex items-center justify-between gap-3 hover:bg-white/25 dark:hover:bg-white/5 active:scale-[0.99] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="material-symbols-outlined text-[20px] text-light-on-surface dark:text-dark-on-surface shrink-0 opacity-85"
                    aria-hidden="true"
                  >
                    {dest.icon}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="archive-heading text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {dest.title}
                    </span>
                    <span className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {dest.subtitle}
                    </span>
                  </div>
                </div>
                <IosForwardChevron size={18} />
              </button>
            ))}
          </div>
        </section>
      </main>

      <ProfileAvatarModal
        open={avatarModalOpen}
        onClose={() => setAvatarModalOpen(false)}
        scope={isUserAuthed ? 'user' : 'owner'}
        onSaved={(kind) => {
          setAvatarToast(
            kind === 'reset'
              ? COPY[language].avatarModal.resetToast
              : COPY[language].avatarModal.savedToast
          );
          window.setTimeout(() => setAvatarToast(null), 3600);
        }}
      />
    </div>
  );
};
