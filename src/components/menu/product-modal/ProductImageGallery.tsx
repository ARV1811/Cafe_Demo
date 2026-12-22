"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { Award, Sparkles } from "lucide-react";
import { MenuItem } from "@/types";
import { useReducedMotionSafe } from "@/hooks";
import { cn } from "@/lib/utils";

interface ProductImageGalleryProps {
  item: MenuItem;
}

export function ProductImageGallery({ item }: ProductImageGalleryProps) {
  const { shouldReduceMotion } = useReducedMotionSafe();

  const images = useMemo(() => {
    const list = [item.image, ...(item.galleryImages ?? [])].filter(Boolean);
    return Array.from(new Set(list));
  }, [item.image, item.galleryImages]);

  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const safeIdx = Math.min(activeImgIndex, Math.max(0, images.length - 1));
  const currentSrc = images[safeIdx] || item.image;
  const isAvailable = item.availabilityStatus === "available";

  return (
    <div className="relative flex h-full w-full flex-col bg-[#EAE0CE]">
      {/* Primary Full-Height Product Photograph */}
      <div className="relative flex-1 min-h-[380px] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSrc}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0.35 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0.35 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            className="relative h-full w-full"
          >
            <Image
              src={currentSrc}
              alt={item.name}
              fill
              priority
              unoptimized={currentSrc.startsWith("data:")}
              sizes="440px"
              className={cn(
                "object-cover object-center",
                !isAvailable && "grayscale-[35%]"
              )}
            />
          </motion.div>
        </AnimatePresence>

        {/* Subtle Top/Bottom Vignette Only for Label Contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#39231C]/45 to-transparent"
        />

        {/* Editorial Bestseller / Chef Recommendation Tag */}
        <div className="absolute left-5 top-5 flex flex-wrap gap-2">
          {!isAvailable ? (
            <span className="border border-[#F8F3EA]/40 bg-[#39231C]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#F8F3EA]">
              Currently Unavailable
            </span>
          ) : item.isChefSpecial ? (
            <span className="inline-flex items-center gap-1.5 border border-[#C6A46A]/65 bg-[#39231C]/88 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#C6A46A] backdrop-blur-xs">
              <Award className="h-3 w-3" />
              Chef&apos;s Recommendation
            </span>
          ) : item.isBestseller ? (
            <span className="inline-flex items-center gap-1.5 border border-[#C6A46A]/55 bg-[#76233D]/92 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#F8F3EA] backdrop-blur-xs">
              <Sparkles className="h-3 w-3 text-[#C6A46A]" />
              House Bestseller
            </span>
          ) : null}
        </div>
      </div>

      {/* Subtle Thumbnail Strip Only When Multiple Gallery Images Exist */}
      {images.length > 1 && (
        <div className="flex items-center gap-2 border-t border-[#C6A46A]/40 bg-[#F8F3EA] px-4 py-2.5">
          {images.map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              onClick={() => setActiveImgIndex(idx)}
              aria-label={`View image ${idx + 1} of ${item.name}`}
              className={cn(
                "relative h-12 w-12 overflow-hidden rounded-lg border transition-all cursor-pointer",
                safeIdx === idx
                  ? "border-[#76233D] ring-2 ring-[#76233D]/25"
                  : "border-[#C6A46A]/45 opacity-70 hover:opacity-100"
              )}
            >
              <Image
                src={src}
                alt={`${item.name} view ${idx + 1}`}
                fill
                unoptimized={src.startsWith("data:")}
                sizes="48px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
