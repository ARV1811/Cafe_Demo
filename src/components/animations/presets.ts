import type { Transition, Variants } from "motion/react";

/**
 * Centralized Brew & Bite animation tokens.
 * Keeps durations, easing curves, and stagger timings consistent site-wide.
 */
export const MOTION_DURATIONS = {
  fast: 0.18,
  base: 0.35,
  editorial: 0.62,
  heroImage: 0.78,
} as const;

export const MOTION_EASING = {
  editorial: [0.22, 1, 0.36, 1] as const,
  smooth: [0.25, 0.8, 0.25, 1] as const,
};

export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 360,
  damping: 30,
};

export const SPRING_DRAWER: Transition = {
  type: "spring",
  stiffness: 310,
  damping: 32,
};

export const STAGGER_PRESETS = {
  cards: 0.06,
  words: 0.045,
  list: 0.04,
} as const;

export const ENTRANCE_VARIANTS: Record<string, Variants> = {
  fadeUp: {
    hidden: { opacity: 0, y: 18 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: MOTION_DURATIONS.editorial,
        ease: MOTION_EASING.editorial,
      },
    },
  },
  scaleIn: {
    hidden: { opacity: 0, scale: 0.95 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: MOTION_DURATIONS.base,
        ease: MOTION_EASING.editorial,
      },
    },
  },
};

export const HOVER_CARD_LIFT = {
  y: -5,
  transition: { duration: 0.24, ease: MOTION_EASING.editorial },
};
