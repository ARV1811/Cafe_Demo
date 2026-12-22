"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { TESTIMONIALS } from "@/data";
import { useReducedMotionSafe } from "@/hooks";
import { ScrollReveal } from "@/components/animations/MotionPrimitives";
import { cn } from "@/lib/utils";

export function TestimonialsSection() {
  const [index, setIndex] = useState(0);
  const { shouldReduceMotion } = useReducedMotionSafe();

  const current = TESTIMONIALS[index];

  const prev = () =>
    setIndex((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  const next = () => setIndex((i) => (i + 1) % TESTIMONIALS.length);

  return (
    <section className="bg-[#FFF0E5]/75 py-12 sm:py-18 lg:py-22">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C1835]">
              Guest Notes
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#362019] sm:text-4xl">
              Loved by Coffee &amp;{" "}
              <span className="font-script font-normal text-[#7C1835]">
                Food Lovers
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous testimonial"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#362019]/15 bg-[#FFFBF7] text-[#362019] hover:border-[#7C1835] hover:text-[#7C1835] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next testimonial"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#362019]/15 bg-[#FFFBF7] text-[#362019] hover:border-[#7C1835] hover:text-[#7C1835] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </ScrollReveal>

        {/* Featured Animated Carousel Card */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={
                  shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex h-full flex-col justify-between rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-7 shadow-editorial sm:p-9"
              >
                <Quote className="h-9 w-9 text-[#F6A078]/60" />

                <p className="mt-5 font-display text-xl leading-relaxed text-[#362019] sm:text-2xl">
                  &ldquo;{current.quote}&rdquo;
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#362019]/10 pt-5">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#7C1835] font-display text-base font-bold text-[#FFFBF7]">
                      {current.avatar}
                    </span>
                    <div>
                      <p className="font-semibold text-[#362019]">
                        {current.name}
                      </p>
                      <p className="text-xs text-[#6E5248]">
                        {current.role} • Ordered {current.orderedItem}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: current.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-4 w-4 fill-[#F6D398] text-[#D99B38]"
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Interactive Selector Stack */}
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            {TESTIMONIALS.map((item, idx) => {
              const active = idx === index;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIndex(idx)}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer",
                    active
                      ? "border-[#7C1835] bg-[#7C1835] text-[#FFFBF7] shadow-burgundy"
                      : "border-[#362019]/10 bg-[#FFFBF7] text-[#362019] hover:border-[#7C1835]/35"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                        active
                          ? "bg-[#F6D398] text-[#362019]"
                          : "bg-[#FFF0E5] text-[#7C1835]"
                      )}
                    >
                      {item.avatar}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {item.name}
                      </p>
                      <p
                        className={cn(
                          "truncate text-xs",
                          active ? "text-[#FFF0E5]/80" : "text-[#6E5248]"
                        )}
                      >
                        {item.orderedItem}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 text-[11px]",
                      active ? "text-[#F6D398]" : "text-[#6E5248]"
                    )}
                  >
                    {item.visitedDate}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
