"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { Search, Star, X } from "lucide-react";
import { menuService } from "@/services";
import { MenuItem } from "@/types";
import { useDebounce } from "@/hooks";
import { useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";
import { VegIndicator } from "@/components/ui";

export function SearchModal() {
  const isOpen = useUIStore((s) => s.isSearchOpen);
  const closeSearch = useUIStore((s) => s.closeSearch);
  const openFoodDetail = useUIStore((s) => s.openFoodDetail);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(false);

  const debounced = useDebounce(query, 180);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    menuService
      .getMenu({ search: debounced })
      .then((res) => {
        if (active) setResults(res.data.slice(0, 6));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debounced, isOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) closeSearch();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeSearch]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeSearch}
            className="fixed inset-0 z-[80] bg-[#362019]/45 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, y: -24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-4 top-20 z-[85] mx-auto max-w-2xl overflow-hidden rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] shadow-editorial"
          >
            <div className="flex items-center gap-3 border-b border-[#362019]/10 px-5 py-4">
              <Search className="h-5 w-5 text-[#7C1835]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search burrata pizza, pasta, espresso, tiramisu..."
                className="flex-1 bg-transparent text-base text-[#362019] placeholder:text-[#6E5248]/70 focus:outline-none"
              />
              <button
                onClick={closeSearch}
                aria-label="Close search"
                className="rounded-full p-1.5 text-[#6E5248] hover:bg-[#FFF0E5] hover:text-[#362019] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-4">
              {loading ? (
                <p className="py-8 text-center text-sm text-[#6E5248]">
                  Searching the kitchen menu...
                </p>
              ) : results.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#6E5248]">
                  No dishes matched &ldquo;{query}&rdquo;. Try pizza, pasta, or matcha.
                </p>
              ) : (
                <div className="space-y-2">
                  <p className="px-2 text-[11px] font-semibold uppercase tracking-widest text-[#6E5248]">
                    {query.trim() ? "Matching Dishes" : "Popular Right Now"}
                  </p>
                  {results.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        closeSearch();
                        openFoodDetail(item);
                      }}
                      className="flex w-full items-center gap-3.5 rounded-2xl p-2.5 text-left transition-colors hover:bg-[#FFF0E5] cursor-pointer"
                    >
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#FFF0E5]">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <VegIndicator isVeg={item.isVeg} />
                          <p className="truncate font-medium text-[#362019]">
                            {item.name}
                          </p>
                        </div>
                        <p className="truncate text-xs text-[#6E5248]">
                          {item.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-[#7C1835]">
                          {formatPrice(item.price)}
                        </p>
                        <p className="inline-flex items-center gap-0.5 text-[11px] text-[#6E5248]">
                          <Star className="h-3 w-3 fill-[#F6D398] text-[#D99B38]" />
                          {item.rating}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
