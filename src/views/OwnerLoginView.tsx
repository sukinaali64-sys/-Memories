import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { getSpringTransition } from '../motionConfig';
import { IosBackButton } from '../components/IosNavIcons';

const GoogleMark: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const OwnerLoginView: React.FC = () => {
  const {
    language,
    activeAppearance,
    navigate,
    authReady,
    firebaseUser,
    isOwnerAuthed,
    isUserAuthed,
    isUserBanned,
    currentUserProfile,
    authDeniedUnauthorized,
    ownerEmail,
    ownerUid,
    authError,
    signInWithGoogle,
    signOutAccount,
  } = useApp();

  const t = COPY[language].auth;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const [signingIn, setSigningIn] = useState(false);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      const res = await signInWithGoogle();
      if (res.ok && res.role === 'owner') {
        navigate('owner-admin');
      } else if (res.ok && res.role === 'user') {
        navigate('profile');
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto px-4 py-6 justify-between">
      {/* Minimalist Frameless iOS Top Bar */}
      <header className="flex items-center justify-between">
        <IosBackButton
          onClick={() => navigate('profile')}
          label={t.backLabel}
          ariaLabel="Back to Profile"
        />
        <span className="archive-heading text-title-md tracking-widest uppercase text-light-on-surface dark:text-dark-on-surface">
          {activeAppearance.appTitle || 'MEMORIES'}
        </span>
        <span className="w-11" aria-hidden="true" />
      </header>

      <main className="flex-1 flex flex-col justify-center gap-5 py-6">
        {/* Suspended Account State */}
        {isUserBanned && firebaseUser && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring}
            className="rounded-[28px] ios-glass-card border-light-error/40 dark:border-dark-error/40 p-6 flex flex-col items-center text-center gap-4"
          >
            <span
              className="material-symbols-outlined text-[34px] text-light-error dark:text-dark-error"
              aria-hidden="true"
            >
              block
            </span>
            <div className="flex flex-col gap-1.5">
              <h1 className="text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {t.suspendedTitle}
              </h1>
              <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.suspendedDesc}
              </p>
              <span className="text-label-sm archive-secondary">{firebaseUser.email}</span>
            </div>
            <div className="w-full flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => signOutAccount()}
                className="w-full py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer ios-pressable"
              >
                {t.signOut}
              </button>
              <button
                type="button"
                onClick={() => navigate('home')}
                className="w-full py-2.5 rounded-full ios-glass-pill text-label-md cursor-pointer ios-pressable"
              >
                {t.returnHome}
              </button>
            </div>
          </motion.section>
        )}

        {/* Authenticated Owner Card */}
        {isOwnerAuthed && firebaseUser && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring}
            className="rounded-[28px] ios-glass-card p-6 flex flex-col items-center text-center gap-4"
          >
            <span
              className="material-symbols-outlined text-[32px] text-light-on-surface dark:text-dark-on-surface"
              aria-hidden="true"
            >
              verified_user
            </span>
            <div className="flex flex-col gap-1">
              <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                {t.ownerSessionBadge}
              </span>
              <h1 className="text-headline-md text-light-on-surface dark:text-dark-on-surface break-all">
                {ownerEmail}
              </h1>
              <span className="text-label-sm archive-secondary font-mono break-all opacity-75">
                UID: {ownerUid}
              </span>
            </div>
            <div className="w-full flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => navigate('owner-admin')}
                className="w-full py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg shadow-sm cursor-pointer ios-pressable"
              >
                {t.openOwnerDashboard}
              </button>
              <button
                type="button"
                onClick={() => navigate('settings')}
                className="w-full py-2.5 rounded-full ios-glass-pill text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer ios-pressable"
              >
                {t.openGlobalSettings}
              </button>
              <button
                type="button"
                onClick={() => signOutAccount()}
                className="w-full py-2.5 rounded-full text-label-md text-light-error dark:text-dark-error cursor-pointer"
              >
                {t.signOut}
              </button>
            </div>
          </motion.section>
        )}

        {/* Authenticated Regular Google Member Card */}
        {isUserAuthed && firebaseUser && currentUserProfile && !isOwnerAuthed && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring}
            className="rounded-[28px] ios-glass-card p-6 flex flex-col items-center text-center gap-4"
          >
            {authDeniedUnauthorized ? (
              <div className="w-full rounded-[16px] bg-light-error-container/70 dark:bg-dark-error-container/70 text-light-on-error-container dark:text-dark-on-error-container p-3 text-label-md">
                <p className="font-medium">{t.ownerOnlyErrorTitle}</p>
                <p className="text-label-sm opacity-90 mt-0.5">{t.ownerOnlyErrorDesc}</p>
              </div>
            ) : (
              <span
                className="material-symbols-outlined text-[32px] text-light-on-surface dark:text-dark-on-surface"
                aria-hidden="true"
              >
                account_circle
              </span>
            )}

            <div className="flex flex-col gap-1">
              <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                {t.memberSessionBadge}
              </span>
              <h1 className="text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {currentUserProfile.displayName}
              </h1>
              <span className="text-label-md archive-secondary">
                {currentUserProfile.username} · {firebaseUser.email}
              </span>
              <p className="text-body-md archive-secondary pt-1">{t.memberWelcomeSub}</p>
            </div>

            <div className="w-full flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => navigate('user-settings')}
                className="w-full py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg shadow-sm cursor-pointer ios-pressable"
              >
                {t.openMySettings}
              </button>
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="w-full py-2.5 rounded-full ios-glass-pill text-label-md inline-flex items-center justify-center gap-2 cursor-pointer ios-pressable"
              >
                <GoogleMark />
                <span>{t.switchAccount}</span>
              </button>
              <button
                type="button"
                onClick={() => signOutAccount()}
                className="w-full py-2 text-label-md text-light-error dark:text-dark-error cursor-pointer"
              >
                {t.signOut}
              </button>
            </div>
          </motion.section>
        )}

        {/* Guest One-Tap Continue with Google Card */}
        {!isOwnerAuthed && !isUserAuthed && !isUserBanned && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring}
            className="rounded-[28px] ios-glass-card p-6 flex flex-col gap-5"
          >
            <div className="flex flex-col gap-2 text-center">
              <span
                className="material-symbols-outlined text-[30px] text-light-on-surface dark:text-dark-on-surface mx-auto"
                aria-hidden="true"
              >
                verified_user
              </span>
              <h1 className="text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {t.welcomeTitle}
              </h1>
              <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.welcomeSub}
              </p>
            </div>

            {authError && (
              <div className="rounded-[14px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-3.5 py-2.5 text-label-md text-center">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={!authReady || signingIn}
              onClick={handleGoogleSignIn}
              className="w-full py-3.5 px-4 rounded-full ios-glass-pill bg-white/80 dark:bg-white/10 text-light-on-surface dark:text-dark-on-surface text-label-lg shadow-sm flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer ios-pressable"
            >
              <GoogleMark />
              <span>{signingIn ? t.signingIn : t.continueGoogle}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('home')}
              className="w-full py-2 text-label-md archive-secondary cursor-pointer"
            >
              {t.returnHome}
            </button>
          </motion.section>
        )}
      </main>

      <footer className="text-center pb-2">
        <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
          {t.footerNote}
        </span>
      </footer>
    </div>
  );
};
