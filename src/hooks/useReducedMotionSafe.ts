"use client";

import { useReducedMotion } from "motion/react";
import { useMediaQuery } from "./useMediaQuery";

export function useReducedMotionSafe(): {
  shouldReduceMotion: boolean;
  isMobile: boolean;
} {
  const prefersReduced = useReducedMotion();
  const isMobile = useMediaQuery("(max-width: 767px)");

  return {
    shouldReduceMotion: Boolean(prefersReduced),
    isMobile,
  };
}
