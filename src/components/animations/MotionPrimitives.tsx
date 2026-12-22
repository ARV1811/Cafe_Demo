"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useInView } from "motion/react";
import { useReducedMotionSafe } from "@/hooks";
import {
  MOTION_DURATIONS,
  MOTION_EASING,
  STAGGER_PRESETS,
} from "./presets";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
  once?: boolean;
}

export function ScrollReveal({
  children,
  className,
  delay = 0,
  yOffset = 20,
  once = true,
}: ScrollRevealProps) {
  const { shouldReduceMotion, isMobile } = useReducedMotionSafe();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: isMobile ? 10 : yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: "-48px" }}
      transition={{
        duration: isMobile ? 0.36 : MOTION_DURATIONS.editorial,
        delay,
        ease: MOTION_EASING.editorial,
      }}
    >
      {children}
    </motion.div>
  );
}

interface WordRevealProps {
  text: string;
  className?: string;
  delay?: number;
}

export function WordReveal({ text, className, delay = 0 }: WordRevealProps) {
  const { shouldReduceMotion, isMobile } = useReducedMotionSafe();
  const words = text.split(" ");

  if (shouldReduceMotion || isMobile) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0"
        >
          <motion.span
            className="inline-block"
            initial={{ y: "105%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              duration: 0.48,
              delay: delay + idx * STAGGER_PRESETS.words,
              ease: MOTION_EASING.editorial,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

interface ClipRevealProps {
  children: React.ReactNode;
  className?: string;
  parallaxY?: number;
}

export function ClipRevealFrame({
  children,
  className,
  parallaxY = 24,
}: ClipRevealProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { shouldReduceMotion, isMobile } = useReducedMotionSafe();

  useEffect(() => {
    const el = containerRef.current;
    if (!el || shouldReduceMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        {
          clipPath: isMobile
            ? "inset(0% 0% 0% 0%)"
            : "inset(8% 0% 8% 0% round 2.5rem)",
          opacity: 0.75,
        },
        {
          clipPath: "inset(0% 0% 0% 0% round 2.5rem)",
          opacity: 1,
          duration: 0.85,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            once: true,
          },
        }
      );

      if (!isMobile && parallaxY !== 0) {
        gsap.fromTo(
          el,
          { y: parallaxY },
          {
            y: -parallaxY * 0.5,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.8,
            },
          }
        );
      }
    }, containerRef);

    return () => ctx.revert();
  }, [shouldReduceMotion, isMobile, parallaxY]);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}

interface StaggerRevealProps {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}

export function StaggerReveal({
  children,
  className,
  staggerDelay = STAGGER_PRESETS.cards,
}: StaggerRevealProps) {
  const { shouldReduceMotion } = useReducedMotionSafe();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-40px" }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { shouldReduceMotion, isMobile } = useReducedMotionSafe();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: isMobile ? 8 : 16 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: isMobile ? 0.34 : 0.48,
            ease: MOTION_EASING.editorial,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

interface AnimatedCounterProps {
  target: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  durationMs?: number;
}

export function AnimatedCounter({
  target,
  suffix = "",
  prefix = "",
  decimals = 0,
  durationMs = 1300,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-30px" });
  const { shouldReduceMotion } = useReducedMotionSafe();
  const [value, setValue] = useState(shouldReduceMotion ? target : 0);

  useEffect(() => {
    if (!inView) return;
    if (shouldReduceMotion) {
      setValue(target);
      return;
    }

    let frameId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [inView, target, durationMs, shouldReduceMotion]);

  return (
    <span ref={ref}>
      {prefix}
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
}
