"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { menuService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { FoodType, MenuCategory, MenuCategoryId, MenuItem } from "@/types";
import { useDebounce } from "@/hooks";

interface UseMenuDataOptions {
  initialCategory?: MenuCategoryId;
}

export type MenuSortOption =
  | "popular"
  | "rating"
  | "price_asc"
  | "price_desc"
  | "prep_asc";

export function useMenuData(options?: UseMenuDataOptions) {
  const [category, setCategory] = useState<MenuCategoryId>(
    options?.initialCategory ?? "all"
  );
  const [search, setSearch] = useState("");
  const [foodType, setFoodType] = useState<FoodType | "all">("all");
  const [bestsellerOnly, setBestsellerOnly] = useState(false);
  const [under350Only, setUnder350Only] = useState(false);
  const [quickPrepOnly, setQuickPrepOnly] = useState(false);
  const [sortBy, setSortBy] = useState<MenuSortOption>("popular");

  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [menuRevision, setMenuRevision] = useState(0);

  const hasLoadedRef = useRef(false);
  const lastMenuSignatureRef = useRef("");
  const debouncedSearch = useDebounce(search, 120);

  // Only trigger menu re-query when menu items or categories actually change
  useEffect(() => {
    const computeSig = () => {
      const snap = cafeRepository.getSnapshot();
      return (
        snap.menuItems
          .map(
            (m) =>
              `${m.id}:${m.name}:${m.price}:${m.availabilityStatus}:${m.publishStatus}:${m.category}`
          )
          .join("|") +
        "::" +
        snap.categories
          .map((c) => `${c.id}:${c.name}:${c.isEnabled}:${c.order}`)
          .join("|")
      );
    };

    lastMenuSignatureRef.current = computeSig();
    return cafeRepository.subscribe(() => {
      const nextSig = computeSig();
      if (nextSig !== lastMenuSignatureRef.current) {
        lastMenuSignatureRef.current = nextSig;
        setMenuRevision((v) => v + 1);
      }
    });
  }, []);

  useEffect(() => {
    let active = true;
    menuService
      .getCategories(false)
      .then((res) => {
        if (active) setCategories(res.data);
      })
      .catch(() => {
        // Categories fallback gracefully
      });
    return () => {
      active = false;
    };
  }, [menuRevision]);

  const fetchMenu = useCallback(async () => {
    // Only show skeleton loader on first cold load; filter/category changes update seamlessly in place
    if (!hasLoadedRef.current) {
      setLoading(true);
    }
    setError(null);
    try {
      const response = await menuService.getMenu({
        category,
        search: debouncedSearch,
        foodType,
        bestsellerOnly,
        maxPrice: under350Only ? 350 : undefined,
        maxPrepMinutes: quickPrepOnly ? 10 : undefined,
        sortBy,
        includeDrafts: false,
        includeDisabledCategories: false,
      });
      setItems(response.data);
      hasLoadedRef.current = true;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load the menu."
      );
    } finally {
      setLoading(false);
    }
  }, [
    category,
    debouncedSearch,
    foodType,
    bestsellerOnly,
    under350Only,
    quickPrepOnly,
    sortBy,
  ]);

  useEffect(() => {
    fetchMenu();
  }, [fetchMenu, menuRevision]);

  const resetFilters = useCallback(() => {
    setCategory("all");
    setSearch("");
    setFoodType("all");
    setBestsellerOnly(false);
    setUnder350Only(false);
    setQuickPrepOnly(false);
    setSortBy("popular");
  }, []);

  return {
    items,
    categories,
    category,
    setCategory,
    search,
    setSearch,
    foodType,
    setFoodType,
    vegOnly: foodType === "veg",
    setVegOnly: (v: boolean) => setFoodType(v ? "veg" : "all"),
    bestsellerOnly,
    setBestsellerOnly,
    under350Only,
    setUnder350Only,
    quickPrepOnly,
    setQuickPrepOnly,
    sortBy,
    setSortBy,
    loading,
    error,
    refetch: fetchMenu,
    resetFilters,
  };
}
