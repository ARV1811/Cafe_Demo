"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  QrCode,
  Sparkles,
  Star,
} from "lucide-react";
import { HERO_SLIDES } from "@/data";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useReducedMotionSafe } from "@/hooks";
import { useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";
import { Button } from "@/components/ui";
import { WordReveal } from "@/components/animations/MotionPrimitives";
import { MOTION_DURATIONS, MOTION_EASING } from "@/components/animations/presets";
import { cn } from "@/lib/utils";

const AVATAR_INITIALS = [
  { initials: "EV", bg: "bg-[#7C1835] text-[#FFFBF7]" },
  { initials: "MS", bg: "bg-[#F6A078] text-[#362019]" },
  { initials: "PN", bg: "bg-[#F6D398] text-[#362019]" },
  { initials: "JM", bg: "bg-[#362019] text-[#FFFBF7]" },
];

export function HeroSection() {
  const [slides, setSlides] = useState(HERO_SLIDES);
  const [activeIndex, setActiveIndex] = useState(0);
  const { shouldReduceMotion, isMobile } = useReducedMotionSafe();
  const openTableModal = useUIStore((s) => s.openTableModal);

  useEffect(() => {
    const syncSlides = () => {
      const nextSlides = cafeRepository.getSnapshot().homepageContent.heroSlides;
      if (nextSlides.length > 0) {
        setSlides(nextSlides);
        setActiveIndex((idx) => (idx >= nextSlides.length ? 0 : idx));
      }
    };
    syncSlides();
    return cafeRepository.subscribe(syncSlides);
  }, []);

  const heroRef = useRef<HTMLElement | null>(null);
  const floatOneRef = useRef<HTMLDivElement | null>(null);
  const floatTwoRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  const slide = slides[activeIndex] ?? slides[0];

  // Auto-advance cinematic slide every 6.5s with GSAP progress timeline
  useEffect(() => {
    if (shouldReduceMotion) return;

    const bar = progressRef.current;
    let tween: gsap.core.Tween | null = null;

    if (bar) {
      gsap.set(bar, { scaleX: 0, transformOrigin: "left center" });
      tween = gsap.to(bar, {
        scaleX: 1,
        duration: 6.5,
        ease: "none",
        onComplete: () => {
          setActiveIndex((prev) => (prev + 1) % slides.length);
        },
      });
    } else {
      const timer = setTimeout(() => {
        setActiveIndex((prev) => (prev + 1) % slides.length);
      }, 6500);
      return () => clearTimeout(timer);
    }

    return () => {
      tween?.kill();
    };
  }, [activeIndex, shouldReduceMotion, slides.length]);

  // Subtle floating ingredients & mouse parallax on desktop only
  useEffect(() => {
    if (shouldReduceMotion || isMobile) return;

    const ctx = gsap.context(() => {
      if (floatOneRef.current) {
        gsap.to(floatOneRef.current, {
          y: -12,
          rotation: 4,
          duration: 3.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
      if (floatTwoRef.current) {
        gsap.to(floatTwoRef.current, {
          y: 10,
          rotation: -3,
          duration: 3.8,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
    }, heroRef);

    return () => ctx.revert();
  }, [shouldReduceMotion, isMobile]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (shouldReduceMotion || isMobile || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / rect.width - 0.5;
    const yRatio = (e.clientY - rect.top) / rect.height - 0.5;

    if (floatOneRef.current) {
      gsap.to(floatOneRef.current, {
        x: xRatio * 18,
        duration: 0.6,
        overwrite: "auto",
      });
    }
    if (floatTwoRef.current) {
      gsap.to(floatTwoRef.current, {
        x: xRatio * -16,
        y: yRatio * -10,
        duration: 0.6,
        overwrite: "auto",
      });
    }
  };

  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () =>
    setActiveIndex((prev) => (prev + 1) % slides.length);

  return (
    <section
      ref={heroRef}
      onMouseMove={handleMouseMove}
      className="relative overflow-hidden bg-[#FFF0E5] pt-20 pb-10 sm:pt-24 sm:pb-16 lg:min-h-[86vh] lg:pt-28"
    >
      {/* Warm Editorial Decorative Backdrop Accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-[440px] w-[440px] rounded-full bg-[#F6D398]/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 h-[360px] w-[360px] rounded-full bg-[#F6A078]/25 blur-3xl"
      />

      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={slide.id}
                initial={
                  shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -12 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5"
              >
                {/* Eyebrow Badge */}
                <div className="inline-flex items-center gap-2 rounded-full border border-[#7C1835]/20 bg-[#FFFBF7] px-3.5 py-1.5 text-xs font-semibold text-[#7C1835] shadow-xs">
                  <Sparkles className="h-3.5 w-3.5 text-[#F6A078]" />
                  <span>{slide.badge}</span>
                  <span className="text-[#362019]/30">•</span>
                  <span className="text-[#362019]">Fresh Ingredients Daily</span>
                </div>

                {/* Main Brand + Editorial Headline */}
                <div className="space-y-2">
                  <p className="font-display text-lg font-medium italic text-[#7C1835] sm:text-xl">
                    Brew &amp; Bite{" "}
                    <span className="font-script text-3xl not-italic text-[#362019] sm:text-4xl">
                      Cafe
                    </span>
                  </p>
                  <h1 className="font-display text-3xl font-bold leading-[1.08] tracking-tight text-[#362019] sm:text-5xl xl:text-6xl">
                    <WordReveal text={slide.headlineTop} />{" "}
                    <motion.span
                      initial={
                        shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.5,
                        delay: 0.16,
                        ease: MOTION_EASING.editorial,
                      }}
                      className="inline-block font-script font-normal text-[#7C1835] text-4xl sm:text-6xl xl:text-7xl"
                    >
                      {slide.headlineScript}
                    </motion.span>
                  </h1>
                </div>

                <p className="text-base font-medium text-[#362019]/90 sm:text-lg">
                  {slide.subheadline}
                </p>

                <p className="max-w-xl text-sm leading-relaxed text-[#6E5248] sm:text-base">
                  {slide.description}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/menu">
                <Button variant="primary" size="lg">
                  {slide.primaryCtaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#menu">
                <Button variant="outline" size="lg" className="bg-[#FFFBF7]/75">
                  {slide.secondaryCtaLabel}
                </Button>
              </a>
              <button
                type="button"
                onClick={openTableModal}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#7C1835]/20 bg-[#FFFBF7] px-4 py-3 text-xs font-semibold text-[#7C1835] transition-colors hover:bg-[#7C1835] hover:text-[#FFFBF7] cursor-pointer"
              >
                <QrCode className="h-4 w-4" />
                Scan / Set Table
              </button>
            </div>

            {/* Social Proof: Customer Avatars + Rating */}
            <div className="flex flex-wrap items-center gap-5 pt-2">
              <div className="flex items-center -space-x-2.5">
                {AVATAR_INITIALS.map((av) => (
                  <span
                    key={av.initials}
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#FFF0E5] text-xs font-bold shadow-xs",
                      av.bg
                    )}
                  >
                    {av.initials}
                  </span>
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="h-3.5 w-3.5 fill-[#F6D398] text-[#D99B38]"
                    />
                  ))}
                  <span className="ml-1 text-sm font-bold text-[#362019]">
                    4.9
                  </span>
                </div>
                <p className="text-xs text-[#6E5248]">
                  Loved by 1,800+ daily table &amp; coffee guests
                </p>
              </div>
            </div>
          </div>

          {/* Right Cinematic Food Visual */}
          <div className="relative lg:col-span-6">
            <div className="relative mx-auto max-w-lg lg:max-w-none">
              {/* Outer Framed Arch Image */}
              <div className="group relative aspect-[16/11] sm:aspect-[4/3.6] lg:aspect-[4/4.1] overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] border-[5px] sm:border-[6px] border-[#FFFBF7] bg-[#FFFBF7] shadow-editorial">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={slide.image}
                    initial={
                      shouldReduceMotion || isMobile
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            scale: 1.09,
                            clipPath: "inset(6% 4% 6% 4% round 2rem)",
                          }
                    }
                    animate={{
                      opacity: 1,
                      scale: 1,
                      clipPath: "inset(0% 0% 0% 0% round 2rem)",
                    }}
                    exit={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.97 }
                    }
                    transition={{
                      duration: isMobile ? 0.35 : MOTION_DURATIONS.heroImage,
                      ease: MOTION_EASING.editorial,
                    }}
                    className="relative h-full w-full"
                  >
                    <Image
                      src={slide.image}
                      alt={slide.featuredDishName}
                      fill
                      priority
                      unoptimized={slide.image.startsWith("data:")}
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Subtle bottom gradient for dish pill legibility */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#362019]/55 to-transparent" />

                {/* Featured Dish Callout Pill */}
                <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-2xl border border-white/25 bg-[#FFFBF7]/92 px-4 py-3 backdrop-blur-md shadow-card">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-[#7C1835]">
                      Featured Plate
                    </p>
                    <p className="font-display text-sm font-bold text-[#362019] sm:text-base">
                      {slide.featuredDishName}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="rounded-full bg-[#7C1835] px-3 py-1 text-xs font-bold text-[#FFFBF7]">
                      {formatPrice(slide.featuredDishPrice)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Floating Ingredient / Craft Note 1 */}
              <div
                ref={floatOneRef}
                className="hidden sm:flex absolute -left-6 top-10 items-center gap-2.5 rounded-2xl border border-[#362019]/10 bg-[#FFFBF7] px-3.5 py-2.5 shadow-card"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6D398]/60 text-sm">
                  🌿
                </span>
                <div>
                  <p className="text-xs font-bold text-[#362019]">
                    {slide.accentNote}
                  </p>
                  <p className="text-[10px] text-[#6E5248]">
                    Eat Well. Live Better.
                  </p>
                </div>
              </div>

              {/* Floating Slogan Pill 2 */}
              <div
                ref={floatTwoRef}
                className="hidden sm:flex absolute -right-4 top-1/3 items-center gap-2 rounded-full border border-[#7C1835]/20 bg-[#7C1835] px-4 py-2 text-xs font-semibold text-[#FFFBF7] shadow-burgundy"
              >
                <span className="h-2 w-2 rounded-full bg-[#F6D398]" />
                <span>Made Fresh to Order</span>
              </div>
            </div>

            {/* Slide Controls & Progress */}
            <div className="mt-5 flex items-center justify-between gap-4">
              <div className="flex flex-1 items-center gap-2">
                {slides.map((s, idx) => {
                  const isCurrent = idx === activeIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`View slide ${idx + 1}: ${s.featuredDishName}`}
                      className={cn(
                        "relative h-2 flex-1 overflow-hidden rounded-full transition-colors cursor-pointer",
                        isCurrent ? "bg-[#362019]/15" : "bg-[#362019]/10 hover:bg-[#362019]/20"
                      )}
                    >
                      {isCurrent && (
                        <div
                          ref={progressRef}
                          className="h-full w-full rounded-full bg-[#7C1835]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous slide"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#362019]/15 bg-[#FFFBF7] text-[#362019] transition-colors hover:border-[#7C1835] hover:text-[#7C1835] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next slide"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#362019]/15 bg-[#FFFBF7] text-[#362019] transition-colors hover:border-[#7C1835] hover:text-[#7C1835] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="mt-10 hidden justify-center lg:flex">
          <a
            href="#menu"
            className="inline-flex flex-col items-center gap-1 text-xs font-medium uppercase tracking-[0.2em] text-[#6E5248] hover:text-[#7C1835] transition-colors"
          >
            <span>Scroll to Menu</span>
            <motion.span
              animate={shouldReduceMotion ? undefined : { y: [0, 5, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            >
              <ChevronDown className="h-4 w-4" />
            </motion.span>
          </a>
        </div>
      </div>
    </section>
  );
}
