/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './views/HomeView';
import { getPageTransition } from './motionConfig';
import { RouteId } from './types';

const GalleryView = lazy(() =>
  import('./views/GalleryView').then((m) => ({ default: m.GalleryView }))
);
const WritingsView = lazy(() =>
  import('./views/WritingsView').then((m) => ({ default: m.WritingsView }))
);
const MusicView = lazy(() =>
  import('./views/MusicView').then((m) => ({ default: m.MusicView }))
);
const ProfileView = lazy(() =>
  import('./views/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const InterestsView = lazy(() =>
  import('./views/InterestsView').then((m) => ({ default: m.InterestsView }))
);
const SettingsView = lazy(() =>
  import('./views/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const UserSettingsView = lazy(() =>
  import('./views/UserSettingsView').then((m) => ({ default: m.UserSettingsView }))
);
const MessagesView = lazy(() =>
  import('./views/MessagesView').then((m) => ({ default: m.MessagesView }))
);
const MediaManagerView = lazy(() =>
  import('./views/MediaManagerView').then((m) => ({ default: m.MediaManagerView }))
);
const OwnerLoginView = lazy(() =>
  import('./views/OwnerLoginView').then((m) => ({ default: m.OwnerLoginView }))
);
const OwnerAdminView = lazy(() =>
  import('./views/OwnerAdminView').then((m) => ({ default: m.OwnerAdminView }))
);

const PRIMARY_TABS: RouteId[] = ['home', 'gallery', 'writings', 'music', 'messages', 'profile'];

const RouteFallback: React.FC = () => (
  <div className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto px-4 pt-5 pb-32 gap-4">
    <div className="h-11 rounded-[18px] ios-glass-card opacity-60 animate-pulse" />
    <div className="h-36 rounded-[24px] ios-glass-card opacity-50 animate-pulse" />
    <div className="h-48 rounded-[24px] ios-glass-card opacity-40 animate-pulse" />
  </div>
);

const AppShell: React.FC = () => {
  const { route, activeAppearance, activeConversationId, accountWallpaper } = useApp();
  const showBottomNav =
    PRIMARY_TABS.includes(route) && !(route === 'messages' && Boolean(activeConversationId));
  const pageTransition = getPageTransition(activeAppearance.transitionSpeed);

  const hasPersonalWallpaper = Boolean(
    accountWallpaper &&
      accountWallpaper.mode !== 'default' &&
      (accountWallpaper.mode !== 'image' || Boolean(accountWallpaper.imageUrl))
  );
  const hasCustomSiteBg = Boolean(activeAppearance.useCustomColors && !hasPersonalWallpaper);

  const customStyle = activeAppearance.useCustomColors
    ? {
        backgroundColor: hasPersonalWallpaper ? undefined : activeAppearance.bgColor,
        color: activeAppearance.headingColor,
      }
    : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <div
        style={customStyle}
        className={`min-h-screen text-light-on-background dark:text-dark-on-background relative overflow-x-clip ${
          hasPersonalWallpaper || hasCustomSiteBg
            ? ''
            : 'bg-light-background dark:bg-dark-background'
        }`}
      >
        {/* Account-isolated personal wallpaper backdrop */}
        {hasPersonalWallpaper && accountWallpaper?.mode === 'color' && (
          <div
            className="fixed inset-0 z-0 pointer-events-none"
            style={{ backgroundColor: accountWallpaper.color }}
            aria-hidden="true"
          />
        )}
        {hasPersonalWallpaper && accountWallpaper?.mode === 'gradient' && (
          <div
            className="fixed inset-0 z-0 pointer-events-none"
            style={{ background: accountWallpaper.gradient }}
            aria-hidden="true"
          />
        )}
        {hasPersonalWallpaper &&
          accountWallpaper?.mode === 'image' &&
          accountWallpaper.imageUrl && (
            <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
              <img
                src={accountWallpaper.imageUrl}
                alt=""
                decoding="async"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-white/30 dark:bg-black/45" />
            </div>
          )}

        {/* Calm monochrome black/gray/silver backdrop visible subtly behind iOS glass surfaces */}
        {!hasPersonalWallpaper && !hasCustomSiteBg && (
          <div className="ios-ambient-canvas" aria-hidden="true" />
        )}

        {/* Active Page Canvas with immediate lightweight fade transition */}
        <div className="relative z-10">
          <Suspense fallback={<RouteFallback />}>
            <motion.div
              key={route}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={pageTransition}
            >
              {route === 'home' && <HomeView />}
              {route === 'gallery' && <GalleryView />}
              {route === 'writings' && <WritingsView />}
              {route === 'music' && <MusicView />}
              {route === 'messages' && <MessagesView />}
              {route === 'media-manager' && <MediaManagerView />}
              {route === 'profile' && <ProfileView />}
              {route === 'interests' && <InterestsView />}
              {route === 'settings' && <SettingsView />}
              {route === 'user-settings' && <UserSettingsView />}
              {route === 'owner-login' && <OwnerLoginView />}
              {route === 'owner-admin' && <OwnerAdminView />}
            </motion.div>
          </Suspense>
        </div>

        {showBottomNav && <BottomNav />}
      </div>
    </MotionConfig>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
