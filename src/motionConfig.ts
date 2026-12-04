import type { Transition } from 'motion/react';
import { TransitionSpeed } from './types';

export function getSpringTransition(speed: TransitionSpeed): Transition {
  if (speed === 'brisk') {
    return { type: 'spring', stiffness: 520, damping: 36, mass: 0.75 };
  }
  if (speed === 'calm') {
    return { type: 'spring', stiffness: 300, damping: 30, mass: 0.9 };
  }
  return { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 };
}

export function getPageTransition(speed: TransitionSpeed): Transition {
  if (speed === 'brisk') {
    return { duration: 0.1, ease: [0.22, 1, 0.36, 1] };
  }
  if (speed === 'calm') {
    return { duration: 0.18, ease: [0.22, 1, 0.36, 1] };
  }
  return { duration: 0.14, ease: [0.22, 1, 0.36, 1] };
}
