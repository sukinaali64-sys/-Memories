import React from 'react';
import { motion } from 'motion/react';

interface IosBackButtonProps {
  onClick: () => void;
  label?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Minimalist iOS-style hairline back arrow with zero borders, outlines, or pill frames.
 * Maintains a >= 44x44 accessible hit target and smooth RTL/LTR directional awareness.
 */
export const IosBackButton: React.FC<IosBackButtonProps> = ({
  onClick,
  label,
  ariaLabel = 'Back',
  className = '',
}) => {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      whileHover={{ opacity: 0.72 }}
      whileTap={{ scale: 0.92, opacity: 0.52 }}
      transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.7 }}
      className={`inline-flex items-center gap-1 min-w-[44px] min-h-[44px] px-1 -ms-2 bg-transparent border-0 outline-none text-light-on-surface dark:text-dark-on-surface cursor-pointer select-none ${className}`}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0 rtl:rotate-180 transition-transform duration-200"
      >
        <polyline points="15 18 9 12 15 6" />
      </svg>
      {label && (
        <span className="text-label-lg font-normal tracking-tight whitespace-nowrap">
          {label}
        </span>
      )}
    </motion.button>
  );
};

interface IosForwardChevronProps {
  className?: string;
  size?: number;
  dir?: 'ltr' | 'rtl' | 'auto';
}

/**
 * Minimalist iOS-style thin chevron for navigation rows and forward transitions.
 * Automatically mirrors in RTL layouts unless an explicit `dir` is provided.
 */
export const IosForwardChevron: React.FC<IosForwardChevronProps> = ({
  className = '',
  size = 18,
  dir = 'auto',
}) => {
  const dirClass =
    dir === 'rtl' ? 'rotate-180' : dir === 'ltr' ? '' : 'rtl:rotate-180';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 opacity-65 transition-transform duration-200 ${dirClass} ${className}`}
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
};

interface IosNavIconButtonProps {
  onClick: () => void;
  ariaLabel: string;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

/**
 * Unframed, frameless transparent minimalist icon button with >=44px hit target.
 */
export const IosNavIconButton: React.FC<IosNavIconButtonProps> = ({
  onClick,
  ariaLabel,
  children,
  className = '',
  disabled = false,
}) => {
  return (
    <motion.button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      whileHover={disabled ? undefined : { opacity: 0.72 }}
      whileTap={disabled ? undefined : { scale: 0.9, opacity: 0.52 }}
      transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.7 }}
      className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] bg-transparent border-0 outline-none text-light-on-surface dark:text-dark-on-surface cursor-pointer disabled:opacity-35 disabled:cursor-default ${className}`}
    >
      {children}
    </motion.button>
  );
};
