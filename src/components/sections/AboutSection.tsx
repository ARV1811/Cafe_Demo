"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Award, Coffee, HeartHandshake, Leaf, Sparkles } from "lucide-react";
import { SEED_HOMEPAGE_CONTENT } from "@/data";
import { cafeRepository } from "@/repositories/cafeRepository";
import {
  AnimatedCounter,
  ClipRevealFrame,
  ScrollReveal,
  StaggerItem,
  StaggerReveal,
} from "@/components/animations/MotionPrimitives";
import { Button } from "@/components/ui";

const PILLARS = [
  {
    icon: Leaf,
    title: "Fresh Ingredients",
    description:
      "San Marzano DOP tomatoes, market herbs, and small-farm dairy delivered every morning.",
  },
  {
    icon: Award,
    title: "Uncompromising Quality",
    description:
      "48-hour cold-fermented sourdough and bronze-die pasta rolled fresh before service.",
  },
  {
    icon: Coffee,
    title: "Our Experience",
    description:
      "Warm sunlit dining, tabletop QR ordering, and barista-crafted single-origin pours.",
  },
  {
    icon: HeartHandshake,
    title: "Customer Satisfaction",
    description:
      "Thoughtful hospitality designed around effortless ordering and memorable meals.",
  },
];

export function AboutSection() {
  const [about, setAbout] = useState(SEED_HOMEPAGE_CONTENT.aboutContent);

  useEffect(() => {
    const sync = () => {
      setAbout(cafeRepository.getSnapshot().homepageContent.aboutContent);
    };
    sync();
    return cafeRepository.subscribe(sync);
  }, []);

  return (
    <section id="about" className="bg-[#FFFBF7] py-12 sm:py-18 lg:py-22 overflow-hidden">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Asymmetrical Editorial Imagery */}
          <div className="relative lg:col-span-6">
            <div className="relative mx-auto max-w-xl">
              <ClipRevealFrame parallaxY={18}>
                <div className="relative aspect-[4/4.6] overflow-hidden rounded-[2.5rem] border-[6px] border-[#FFF0E5] shadow-editorial">
                  <Image
                    src={about.cafeImage}
                    alt="Brew & Bite Cafe sunlit dining lounge"
                    fill
                    unoptimized={about.cafeImage.startsWith("data:")}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              </ClipRevealFrame>

              {/* Overlapping Inset Dish Card */}
              <div className="hidden sm:block absolute -bottom-8 -right-6 w-56 overflow-hidden rounded-3xl border-4 border-[#FFFBF7] bg-[#FFFBF7] shadow-editorial">
                <div className="relative h-36 w-full">
                  <Image
                    src={about.insetDishImage}
                    alt="Handmade pasta at Brew & Bite"
                    fill
                    unoptimized={about.insetDishImage.startsWith("data:")}
                    sizes="224px"
                    className="object-cover"
                  />
                </div>
                <div className="p-3 text-center">
                  <p className="font-display text-sm font-bold text-[#362019]">
                    Eat Well. Live Better.
                  </p>
                  <p className="text-[11px] text-[#7C1835] font-medium">
                    {about.insetCaption}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Editorial Story */}
          <ScrollReveal delay={0.1} className="lg:col-span-6 space-y-6">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#7C1835]">
                <Sparkles className="h-3.5 w-3.5" />
                {about.eyebrow}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-[#362019] sm:text-4xl lg:text-5xl">
                {about.headline}{" "}
                <span className="font-script font-normal text-[#7C1835]">
                  Craft
                </span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#6E5248] sm:text-base">
                {about.storyParagraph}
              </p>
            </div>

            {/* 4 Pillars */}
            <StaggerReveal className="grid gap-4 sm:grid-cols-2">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <StaggerItem
                    key={pillar.title}
                    className="rounded-2xl border border-[#362019]/8 bg-[#FFF0E5]/55 p-4"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#7C1835] text-[#FFFBF7]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="mt-3 font-display text-base font-bold text-[#362019]">
                      {pillar.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#6E5248]">
                      {pillar.description}
                    </p>
                  </StaggerItem>
                );
              })}
            </StaggerReveal>

            {/* Animated Counters */}
            <div className="grid grid-cols-3 gap-4 rounded-3xl border border-[#362019]/10 bg-[#FFF0E5] p-5 text-center">
              <div>
                <p className="font-display text-2xl font-bold text-[#7C1835] sm:text-3xl">
                  <AnimatedCounter target={48} suffix="h" />
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#6E5248]">
                  Dough Fermentation
                </p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#7C1835] sm:text-3xl">
                  <AnimatedCounter target={100} suffix="%" />
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#6E5248]">
                  Freshly Prepared
                </p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#7C1835] sm:text-3xl">
                  <AnimatedCounter target={4.9} decimals={1} suffix="★" />
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#6E5248]">
                  Guest Satisfaction
                </p>
              </div>
            </div>

            <div className="pt-1">
              <Link href="/menu?table=T12">
                <Button variant="primary" size="lg">
                  Try QR Table Ordering
                </Button>
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
