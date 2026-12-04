import React from 'react';
import { motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { getSpringTransition } from '../motionConfig';
import { RouteId } from '../types';

const TABS: { id: RouteId; icon: string; key: keyof (typeof COPY)['en']['nav'] }[] = [
  { id: 'home', icon: 'home', key: 'home' },
  { id: 'gallery', icon: 'photo_library', key: 'gallery' },
  { id: 'writings', icon: 'article', key: 'writings' },
  { id: 'music', icon: 'album', key: 'music' },
  { id: 'messages', icon: 'chat_bubble_outline', key: 'messages' },
  { id: 'profile', icon: 'person', key: 'profile' },
];

export const BottomNav: React.FC = () => {
  const { route, navigate, language, activeAppearance, totalUnreadChats } = useApp();
  const t = COPY[language].nav;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);

  return (
    <nav
      aria-label="App navigation"
      className="fixed bottom-3.5 inset-x-2.5 md:max-w-xl md:mx-auto z-40 rounded-[26px] ios-glass-dock px-1 py-1.5 flex items-center justify-around"
    >
      {TABS.map((tab) => {
        const active = route === tab.id;
        const badgeCount = tab.id === 'messages' ? totalUnreadChats : 0;
        return (
          <motion.button
            key={tab.id}
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => navigate(tab.id)}
            aria-current={active ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[46px] min-w-[48px] sm:min-w-[58px] px-1.5 sm:px-3 py-1 rounded-[20px] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 ${
              active
                ? 'text-light-on-primary dark:text-dark-on-primary'
                : 'archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            {active && (
              <motion.span
                layoutId="iosBottomNavActivePill"
                transition={spring}
                aria-hidden="true"
                className="absolute inset-0 rounded-[20px] bg-light-primary/92 dark:bg-dark-primary/92 shadow-sm"
              />
            )}
            <span className="relative z-10 inline-flex items-center justify-center">
              <span
                className={`material-symbols-outlined text-[20px] ${
                  active ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                {tab.icon}
              </span>
              {badgeCount > 0 && (
                <span className="absolute -top-1.5 -end-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-[10px] font-semibold flex items-center justify-center tabular-nums shadow-sm">
                  {badgeCount > 99 ? '99+' : badgeCount}
                </span>
              )}
            </span>
            <span className="relative z-10 text-[10px] sm:text-label-sm leading-tight">
              {t[tab.key]}
            </span>
          </motion.button>
        );
      })}
    </nav>
  );
};
