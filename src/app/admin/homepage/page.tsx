"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink, Send, Sparkles, Upload } from "lucide-react";
import { homepageService, menuService } from "@/services";
import { HomepageContent, MenuItem } from "@/types";
import { SEED_HOMEPAGE_CONTENT } from "@/data";
import { useUIStore } from "@/store";
import { Button } from "@/components/ui";
import { ConfirmModal } from "@/components/admin/ConfirmModal";

export default function AdminHomepageManagementPage() {
  const pushToast = useUIStore((s) => s.pushToast);

  const [content, setContent] = useState<HomepageContent>(
    SEED_HOMEPAGE_CONTENT
  );
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedSlideIdx, setSelectedSlideIdx] = useState(0);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      homepageService.getHomepageContent(),
      menuService.getMenu({ includeDrafts: false }),
    ]).then(([homeRes, menuRes]) => {
      setContent(homeRes.data);
      setMenuItems(menuRes.data);
    });
  }, []);

  const slide = content.heroSlides[selectedSlideIdx] ?? content.heroSlides[0];

  const updateActiveSlide = (patch: Partial<typeof slide>) => {
    setContent((prev) => ({
      ...prev,
      heroSlides: prev.heroSlides.map((s, idx) =>
        idx === selectedSlideIdx ? { ...s, ...patch } : s
      ),
    }));
  };

  const handleHeroImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateActiveSlide({ image: String(reader.result) });
    reader.readAsDataURL(file);
  };

  const toggleFeaturedDish = (dishId: string) => {
    setContent((prev) => {
      const exists = prev.featuredDishIds.includes(dishId);
      return {
        ...prev,
        featuredDishIds: exists
          ? prev.featuredDishIds.filter((id) => id !== dishId)
          : [...prev.featuredDishIds, dishId],
      };
    });
  };

  const handlePublish = async () => {
    setSaving(true);
    try {
      await homepageService.updateHomepageContent(content);
      pushToast({
        title: "Homepage Published!",
        description: "Hero slides, promo banner & About story updated live.",
        tone: "success",
      });
      setConfirmPublish(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#362019]">
            Homepage{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Studio
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Customize hero slides, featured dishes, promotional banner, and About story.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link href="/" target="_blank">
            <Button variant="outline" size="md">
              <ExternalLink className="h-4 w-4" />
              Preview Home Page
            </Button>
          </Link>
          <Button
            variant="primary"
            size="md"
            onClick={() => setConfirmPublish(true)}
          >
            <Send className="h-4 w-4" />
            Publish Changes
          </Button>
        </div>
      </div>

      {/* Hero Slides Editor */}
      <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#362019]">
              Hero Carousel Slides
            </h2>
            <p className="text-xs text-[#6E5248]">
              Select a slide below to edit its headline, visual, and call-to-action.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {content.heroSlides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSlideIdx(idx)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  idx === selectedSlideIdx
                    ? "bg-[#7C1835] text-[#FFFBF7]"
                    : "border border-[#362019]/15 bg-[#FFF0E5]/60 text-[#362019]"
                }`}
              >
                Slide {idx + 1}: {s.headlineScript}
              </button>
            ))}
          </div>
        </div>

        {slide && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold">Hero Heading</label>
                  <input
                    type="text"
                    value={slide.headlineTop}
                    onChange={(e) =>
                      updateActiveSlide({ headlineTop: e.target.value })
                    }
                    className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">
                    Script Highlight Word
                  </label>
                  <input
                    type="text"
                    value={slide.headlineScript}
                    onChange={(e) =>
                      updateActiveSlide({ headlineScript: e.target.value })
                    }
                    className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold">Subheadline</label>
                <input
                  type="text"
                  value={slide.subheadline}
                  onChange={(e) =>
                    updateActiveSlide({ subheadline: e.target.value })
                  }
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold">Hero Description</label>
                <textarea
                  rows={2}
                  value={slide.description}
                  onChange={(e) =>
                    updateActiveSlide({ description: e.target.value })
                  }
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold">Primary CTA Text</label>
                  <input
                    type="text"
                    value={slide.primaryCtaLabel}
                    onChange={(e) =>
                      updateActiveSlide({ primaryCtaLabel: e.target.value })
                    }
                    className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Secondary CTA Text</label>
                  <input
                    type="text"
                    value={slide.secondaryCtaLabel}
                    onChange={(e) =>
                      updateActiveSlide({ secondaryCtaLabel: e.target.value })
                    }
                    className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 lg:col-span-5">
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-[#362019]/15 bg-[#FFF0E5]">
                <Image
                  src={slide.image}
                  alt={slide.featuredDishName}
                  fill
                  unoptimized={slide.image.startsWith("data:")}
                  sizes="400px"
                  className="object-cover"
                />
              </div>
              <label className="inline-flex items-center gap-1.5 rounded-full bg-[#7C1835] px-4 py-2 text-xs font-semibold text-[#FFFBF7] cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                Replace Slide Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleHeroImageFile}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        )}
      </section>

      {/* Featured Dishes & Promo Banner */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4 lg:col-span-6">
          <h2 className="font-display text-xl font-bold text-[#362019]">
            Featured Dishes &amp; Collections
          </h2>
          <div className="flex flex-wrap gap-2">
            {menuItems.map((item) => {
              const selected = content.featuredDishIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleFeaturedDish(item.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    selected
                      ? "border-[#7C1835] bg-[#7C1835] text-white"
                      : "border-[#362019]/15 bg-[#FFF0E5]/55 text-[#362019]"
                  }`}
                >
                  {selected ? "★ " : ""}
                  {item.name}
                </button>
              );
            })}
          </div>

          <div className="border-t border-[#362019]/10 pt-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#7C1835]">
              Seasonal Collections
            </p>
            {content.seasonalCollections.map((col, idx) => (
              <div
                key={col.id}
                className="rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/50 p-3 space-y-2"
              >
                <input
                  type="text"
                  value={col.title}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      seasonalCollections: prev.seasonalCollections.map((c, i) =>
                        i === idx ? { ...c, title: e.target.value } : c
                      ),
                    }))
                  }
                  className="w-full rounded-xl border border-[#362019]/15 bg-white px-3 py-1.5 text-sm font-bold"
                />
                <input
                  type="text"
                  value={col.subtitle}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      seasonalCollections: prev.seasonalCollections.map((c, i) =>
                        i === idx ? { ...c, subtitle: e.target.value } : c
                      ),
                    }))
                  }
                  className="w-full rounded-xl border border-[#362019]/15 bg-white px-3 py-1.5 text-xs text-[#6E5248]"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Promo Banner & About Section */}
        <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4 lg:col-span-6">
          <h2 className="font-display text-xl font-bold text-[#362019]">
            Promotional Banner &amp; About Story
          </h2>

          <div className="rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7C1835]">
                <Sparkles className="h-3.5 w-3.5" />
                Promotional Banner
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={content.promoBanner.enabled}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      promoBanner: {
                        ...prev.promoBanner,
                        enabled: e.target.checked,
                      },
                    }))
                  }
                  className="accent-[#7C1835]"
                />
                Enabled
              </label>
            </div>
            <input
              type="text"
              value={content.promoBanner.text}
              onChange={(e) =>
                setContent((prev) => ({
                  ...prev,
                  promoBanner: { ...prev.promoBanner, text: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
            />
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold">About Headline</label>
              <input
                type="text"
                value={content.aboutContent.headline}
                onChange={(e) =>
                  setContent((prev) => ({
                    ...prev,
                    aboutContent: {
                      ...prev.aboutContent,
                      headline: e.target.value,
                    },
                  }))
                }
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold">Our Story Copy</label>
              <textarea
                rows={4}
                value={content.aboutContent.storyParagraph}
                onChange={(e) =>
                  setContent((prev) => ({
                    ...prev,
                    aboutContent: {
                      ...prev.aboutContent,
                      storyParagraph: e.target.value,
                    },
                  }))
                }
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
              />
            </div>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={confirmPublish}
        tone="primary"
        title="Publish Homepage Updates?"
        description="Your updated hero slides, promotional banner, and About section will go live on the Brew & Bite Cafe homepage."
        confirmLabel="Publish Live"
        loading={saving}
        onConfirm={handlePublish}
        onCancel={() => setConfirmPublish(false)}
      />
    </div>
  );
}
