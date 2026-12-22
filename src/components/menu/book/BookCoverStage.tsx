"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { BookOpen, Bookmark, FastForward, QrCode } from "lucide-react";
import { useReducedMotionSafe } from "@/hooks";
import { useTableStore } from "@/store";
import { CornerFiligree, CoverBotanicalCrest } from "./EditorialIllustrations";
import { cn } from "@/lib/utils";

interface BookCoverStageProps {
  totalChapters: number;
  totalDishes: number;
  savedBookmarkTitle?: string | null;
  onOpenBook: (resumeBookmark?: boolean) => void;
}

export function BookCoverStage({
  totalChapters,
  totalDishes,
  savedBookmarkTitle,
  onOpenBook,
}: BookCoverStageProps) {
  const { shouldReduceMotion } = useReducedMotionSafe();
  const tableNumber = useTableStore((s) => s.tableNumber);
  const [isOpening, setIsOpening] = useState(false);

  const handleOpen = (resumeBookmark = false) => {
    if (isOpening) return;
    if (shouldReduceMotion) {
      onOpenBook(resumeBookmark);
      return;
    }
    setIsOpening(true);
    setTimeout(() => {
      onOpenBook(resumeBookmark);
    }, 620);
  };

  return (
    <div className="relative mx-auto flex min-h-[580px] max-w-4xl flex-col items-center justify-center py-6">
      {/* Book Stage Perspective Container */}
      <motion.div
        animate={
          isOpening && !shouldReduceMotion
            ? { scale: 1.02, y: -4 }
            : { scale: 1, y: 0 }
        }
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-[540px]"
        style={{ perspective: "2000px" }}
      >
        {/* Revealed Ivory Inside Folio Underneath Cover */}
        <div
          aria-hidden="true"
          className="absolute inset-y-2 left-4 right-0 rounded-r-2xl border border-[#C6A46A]/45 bg-[#F8F3EA] p-10 shadow-editorial flex flex-col justify-between"
        >
          <div className="flex items-center justify-between border-b border-[#C6A46A]/35 pb-3 text-[11px] uppercase tracking-[0.24em] text-[#76233D]">
            <span>Inside Cover • Ex Libris</span>
            <span>Edition 2026</span>
          </div>
          <div className="my-auto text-center space-y-2 opacity-80">
            <p className="font-script text-3xl text-[#76233D]">
              Crafted with warmth
            </p>
            <p className="font-display text-xl italic text-[#39231C]">
              Brew &amp; Bite Culinary Journal
            </p>
          </div>
          <div className="border-t border-[#C6A46A]/35 pt-3 text-center text-[10px] tracking-[0.2em] text-[#302B29]/70 uppercase">
            Opening Chapter Index...
          </div>
        </div>

        {/* Layered Fore-Edge Paper Thickness on Right Side */}
        <div
          aria-hidden="true"
          className="absolute inset-y-2.5 -right-2 w-2.5 rounded-r-lg border-y border-r border-[#C6A46A]/40 bg-gradient-to-r from-[#EAE0CE] via-[#F8F3EA] to-[#EAE0CE]"
        />

        {/* Animated Front Hardcover */}
        <motion.div
          initial={false}
          animate={
            isOpening && !shouldReduceMotion
              ? { rotateY: -122, opacity: 0.15 }
              : { rotateY: 0, opacity: 1 }
          }
          transition={{ duration: 0.62, ease: [0.32, 0.08, 0.24, 1] }}
          style={{ transformOrigin: "left center", transformStyle: "preserve-3d" }}
          className={cn(
            "relative z-10 overflow-hidden rounded-r-[1.5rem] rounded-l-md border border-[#C6A46A]/45 bg-[#39231C] p-6 text-[#F8F3EA] shadow-[24px_26px_60px_-14px_rgba(32,18,14,0.65)] sm:p-9"
          )}
        >
          {/* Subtle Hardcover Cloth Grain Texture */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(circle at 75% 20%, rgba(198,164,106,0.22), transparent 55%), radial-gradient(circle at 20% 80%, rgba(118,35,61,0.35), transparent 60%)",
            }}
          />

          {/* Bound Left Spine with Embossed Gold Bands */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#231410] via-[#4A2E25] to-[#39231C] border-r border-[#C6A46A]/35 flex flex-col justify-between py-12"
          >
            <span className="block h-1.5 w-full bg-[#C6A46A]/65" />
            <span className="block h-24 w-1.5 mx-auto rounded-full bg-[#76233D] ring-1 ring-[#C6A46A]/50" />
            <span className="block h-1.5 w-full bg-[#C6A46A]/65" />
          </div>

          {/* Inner Ornamental Gold Frame */}
          <div className="relative ml-5 flex min-h-[490px] flex-col justify-between border border-[#C6A46A]/55 p-6 sm:p-7">
            <CornerFiligree className="absolute left-2 top-2 h-7 w-7 text-[#C6A46A]" />
            <CornerFiligree className="absolute right-2 top-2 h-7 w-7 rotate-90 text-[#C6A46A]" />
            <CornerFiligree className="absolute bottom-2 left-2 h-7 w-7 -rotate-90 text-[#C6A46A]" />
            <CornerFiligree className="absolute bottom-2 right-2 h-7 w-7 rotate-180 text-[#C6A46A]" />

            {/* Top Crest & Volume Number */}
            <div className="flex items-center justify-between gap-2 border-b border-[#C6A46A]/30 pb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#C6A46A]">
              <span>Volume 01</span>
              {tableNumber ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#C6A46A]/50 bg-[#76233D]/80 px-2.5 py-0.5 text-[10px] tracking-[0.16em] text-[#F8F3EA]">
                  <QrCode className="h-3 w-3 text-[#C6A46A]" />
                  Table {tableNumber}
                </span>
              ) : (
                <span>Artisan Edition</span>
              )}
            </div>

            {/* Illustrated Centerpiece & Typography */}
            <div className="my-4 flex flex-col items-center text-center">
              <CoverBotanicalCrest className="h-32 w-56 sm:h-36 sm:w-64" />

              <p className="mt-2 font-script text-2xl text-[#C6A46A] sm:text-3xl">
                Culinary Journal
              </p>

              <h1 className="mt-1 font-display text-3xl font-bold tracking-wide text-[#F8F3EA] sm:text-4xl">
                BREW &amp; BITE
                <span className="block text-xl font-medium tracking-[0.22em] text-[#C6A46A] mt-1">
                  CAFÉ
                </span>
              </h1>

              <div className="my-4 flex items-center gap-3 w-44">
                <span className="h-px flex-1 bg-[#C6A46A]/50" />
                <span className="h-1.5 w-1.5 rotate-45 bg-[#C6A46A]" />
                <span className="h-px flex-1 bg-[#C6A46A]/50" />
              </div>

              <p className="max-w-xs font-display text-sm italic leading-relaxed text-[#EAE0CE]">
                &ldquo;A Collection of Good Food &amp; Good Moments.&rdquo;
              </p>
            </div>

            {/* Cover Actions */}
            <div className="space-y-3 border-t border-[#C6A46A]/30 pt-4 text-center">
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={isOpening}
                  onClick={() => handleOpen(false)}
                  className="inline-flex items-center gap-2 rounded-full border border-[#C6A46A]/70 bg-[#76233D] px-7 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[#F8F3EA] shadow-lg transition-all hover:bg-[#8E2A49] hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  <BookOpen className="h-4 w-4 text-[#C6A46A]" />
                  {isOpening ? "Opening Pages..." : "Open Menu"}
                </button>

                {savedBookmarkTitle && !isOpening && (
                  <button
                    type="button"
                    onClick={() => handleOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#C6A46A]/45 bg-white/8 px-4 py-2.5 text-xs font-semibold text-[#EAE0CE] transition-colors hover:bg-white/15 cursor-pointer"
                  >
                    <Bookmark className="h-3.5 w-3.5 text-[#C6A46A]" />
                    Resume: {savedBookmarkTitle}
                  </button>
                )}
              </div>

              <p className="text-[10px] uppercase tracking-[0.22em] text-[#C6A46A]/80">
                {totalChapters} Chapters • {totalDishes} Handcrafted Selections
              </p>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Skip Intro Control (Visible during opening animation) */}
      {isOpening && (
        <button
          type="button"
          onClick={() => onOpenBook(false)}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#39231C]/20 bg-[#F8F3EA] px-4 py-1.5 text-xs font-semibold text-[#76233D] shadow-xs hover:bg-[#EAE0CE] cursor-pointer"
        >
          <FastForward className="h-3.5 w-3.5" />
          Skip Intro
        </button>
      )}
    </div>
  );
}
