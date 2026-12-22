"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Check, Copy, Sparkles } from "lucide-react";
import { OFFERS, COUPONS } from "@/data";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useReducedMotionSafe } from "@/hooks";
import { useCartStore, useUIStore } from "@/store";
import { ScrollReveal, StaggerItem, StaggerReveal } from "@/components/animations/MotionPrimitives";
import { cn } from "@/lib/utils";

export function OffersSection() {
  const { shouldReduceMotion } = useReducedMotionSafe();
  const applyCoupon = useCartStore((s) => s.applyCoupon);
  const pushToast = useUIStore((s) => s.pushToast);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [offers, setOffers] = useState(OFFERS);
  const [coupons, setCoupons] = useState(COUPONS);

  useEffect(() => {
    const sync = () => {
      const snap = cafeRepository.getSnapshot();
      setOffers(snap.offers.filter((o) => o.isActive !== false));
      setCoupons(snap.coupons);
    };
    sync();
    return cafeRepository.subscribe(sync);
  }, []);

  const handleUseOffer = (couponCode: string) => {
    const found = coupons.find((c) => c.code === couponCode);
    if (found) {
      applyCoupon(found);
      pushToast({
        title: `Promo ${found.code} Ready`,
        description: found.description,
        tone: "success",
      });
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(couponCode).catch(() => {});
    }
    setCopiedCode(couponCode);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <section id="offers" className="relative bg-[#FFF0E5] py-12 sm:py-18 lg:py-22">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#7C1835]">
              <Sparkles className="h-3.5 w-3.5" />
              Curated Cafe Privileges
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#362019] sm:text-4xl lg:text-5xl">
              Seasonal Combos &amp;{" "}
              <span className="font-script font-normal text-[#7C1835]">
                Sweet Offers
              </span>
            </h2>
          </div>
          <Link
            href="/menu"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7C1835] hover:underline"
          >
            Order with Offers
            <ArrowRight className="h-4 w-4" />
          </Link>
        </ScrollReveal>

        <StaggerReveal className="mt-10 grid gap-6 md:grid-cols-2">
          {offers.map((offer) => {
            const isBurgundy = offer.accentTone === "burgundy";
            const isGolden = offer.accentTone === "golden";

            return (
              <StaggerItem key={offer.id}>
                <motion.div
                  whileHover={shouldReduceMotion ? undefined : { y: -4 }}
                  transition={{ duration: 0.25 }}
                  className={cn(
                    "group relative flex flex-col overflow-hidden rounded-3xl border shadow-card sm:flex-row",
                    isBurgundy
                      ? "border-[#7C1835]/20 bg-[#7C1835] text-[#FFFBF7]"
                      : isGolden
                        ? "border-[#F6D398] bg-[#FFFBF7] text-[#362019]"
                        : "border-[#F6A078]/40 bg-[#FFFBF7] text-[#362019]"
                  )}
                >
                  {/* Image */}
                  <div className="relative h-52 w-full shrink-0 overflow-hidden sm:h-auto sm:w-48">
                    <Image
                      src={offer.image}
                      alt={offer.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 200px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span
                      className={cn(
                        "absolute left-3 top-3 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm",
                        isBurgundy
                          ? "bg-[#F6D398] text-[#362019]"
                          : "bg-[#7C1835] text-[#FFFBF7]"
                      )}
                    >
                      {offer.highlightTag}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p
                        className={cn(
                          "text-[11px] font-semibold uppercase tracking-widest",
                          isBurgundy ? "text-[#F6D398]" : "text-[#7C1835]"
                        )}
                      >
                        {offer.badge}
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-bold">
                        {offer.title}
                      </h3>
                      <p
                        className={cn(
                          "mt-2 text-xs leading-relaxed sm:text-sm",
                          isBurgundy ? "text-[#FFF0E5]/85" : "text-[#6E5248]"
                        )}
                      >
                        {offer.description}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-current/10">
                      <span
                        className={cn(
                          "text-[11px]",
                          isBurgundy ? "text-[#FFF0E5]/75" : "text-[#6E5248]"
                        )}
                      >
                        {offer.validUntil}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleUseOffer(offer.couponCode)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors cursor-pointer",
                          isBurgundy
                            ? "bg-[#FFFBF7] text-[#7C1835] hover:bg-[#F6D398]"
                            : "bg-[#7C1835] text-[#FFFBF7] hover:bg-[#5E1027]"
                        )}
                      >
                        {copiedCode === offer.couponCode ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Applied {offer.couponCode}
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Use {offer.couponCode}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </motion.div>
              </StaggerItem>
            );
          })}
        </StaggerReveal>
      </div>
    </section>
  );
}
