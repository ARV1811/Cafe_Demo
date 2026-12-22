"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import {
  CustomizationGroup,
  MenuItem,
  MenuItemAddon,
  MenuItemSize,
} from "@/types";
import { menuService } from "@/services";
import { useReducedMotionSafe } from "@/hooks";
import { useCartStore, useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";
import { ErrorState } from "@/components/ui";
import { ProductImageGallery } from "./ProductImageGallery";
import { ProductInformation } from "./ProductInformation";
import {
  KitchenInstructions,
  ProductAddonSelector,
  ProductCustomisationGroups,
  ProductSizeSelector,
} from "./ProductCustomisationSections";
import { RecommendedPairings } from "./RecommendedPairings";
import { ProductNutrition } from "./ProductNutrition";
import { ProductOrderingFooter } from "./ProductOrderingFooter";

interface DesktopEditorialProductModalProps {
  initialItem: MenuItem | null;
  onClose: () => void;
}

export function DesktopEditorialProductModal({
  initialItem,
  onClose,
}: DesktopEditorialProductModalProps) {
  const { shouldReduceMotion } = useReducedMotionSafe();
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useUIStore((s) => s.pushToast);

  const [item, setItem] = useState<MenuItem | null>(initialItem);
  const [apiError, setApiError] = useState<string | null>(null);

  const [selectedSize, setSelectedSize] = useState<MenuItemSize | undefined>();
  const [selectedAddons, setSelectedAddons] = useState<MenuItemAddon[]>([]);
  const [selectedByGroup, setSelectedByGroup] = useState<
    Record<string, string[]>
  >({});
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});
  const [quantity, setQuantity] = useState(1);
  const [specialNote, setSpecialNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  // Synchronize fresh product details via existing menuService without dropping initial preview
  useEffect(() => {
    if (!initialItem) {
      setItem(null);
      return;
    }

    setItem(initialItem);
    setApiError(null);
    setSelectedSize(initialItem.sizes?.[0]);
    setSelectedAddons([]);
    setQuantity(1);
    setSpecialNote("");
    setValidationErrors({});
    setIsSubmitting(false);
    setJustAdded(false);

    // Pre-select default option for single-select required customization groups if 1 exists, else start clean
    const initialGroups: Record<string, string[]> = {};
    (initialItem.customizationGroups ?? []).forEach((g) => {
      initialGroups[g.id] = [];
    });
    setSelectedByGroup(initialGroups);

    let cancelled = false;
    menuService
      .getMenuItemById(initialItem.id)
      .then((res) => {
        if (!cancelled && res.data) {
          setItem(res.data);
        }
      })
      .catch(() => {
        // Keep initialItem rendered gracefully if background sync fails
      });

    return () => {
      cancelled = true;
    };
  }, [initialItem]);

  useEffect(() => {
    if (!initialItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [initialItem, isSubmitting, onClose]);

  const groupAddonSelections: MenuItemAddon[] = useMemo(() => {
    if (!item?.customizationGroups) return [];
    const mapped: MenuItemAddon[] = [];
    item.customizationGroups.forEach((group) => {
      const pickedIds = selectedByGroup[group.id] ?? [];
      pickedIds.forEach((optId) => {
        const opt = group.options.find((o) => o.id === optId);
        if (opt) {
          mapped.push({
            id: `${group.id}:${opt.id}`,
            label: `${group.name}: ${opt.label}`,
            price: opt.additionalPrice,
          });
        }
      });
    });
    return mapped;
  }, [item?.customizationGroups, selectedByGroup]);

  if (!initialItem || !item) return null;

  const isAvailable = item.availabilityStatus === "available";
  const allAddons: MenuItemAddon[] = [...selectedAddons, ...groupAddonSelections];

  const sizeDelta = selectedSize?.priceDelta ?? 0;
  const addonsTotal = allAddons.reduce((sum, a) => sum + a.price, 0);
  const unitPrice = Number((item.price + sizeDelta + addonsTotal).toFixed(2));
  const totalPrice = Number((unitPrice * quantity).toFixed(2));

  const toggleAddon = (addon: MenuItemAddon) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.id === addon.id)
        ? prev.filter((a) => a.id !== addon.id)
        : [...prev, addon]
    );
  };

  const handleToggleGroupOption = (
    group: CustomizationGroup,
    optionId: string
  ) => {
    setValidationErrors((prev) => {
      if (!prev[group.id]) return prev;
      const next = { ...prev };
      delete next[group.id];
      return next;
    });

    setSelectedByGroup((prev) => {
      const current = prev[group.id] ?? [];
      if (group.maxSelection === 1) {
        const nextVal =
          current.includes(optionId) && !group.required ? [] : [optionId];
        return { ...prev, [group.id]: nextVal };
      }

      if (current.includes(optionId)) {
        return {
          ...prev,
          [group.id]: current.filter((id) => id !== optionId),
        };
      }

      if (group.maxSelection > 0 && current.length >= group.maxSelection) {
        return {
          ...prev,
          [group.id]: [...current.slice(1), optionId],
        };
      }

      return { ...prev, [group.id]: [...current, optionId] };
    });
  };

  const handleAddToOrder = async () => {
    if (!isAvailable || isSubmitting || justAdded) return;

    // Validate any mandatory customization groups
    const nextErrors: Record<string, string> = {};
    (item.customizationGroups ?? []).forEach((group) => {
      const count = (selectedByGroup[group.id] ?? []).length;
      const minReq = group.required ? Math.max(1, group.minSelection) : group.minSelection;
      if (minReq > 0 && count < minReq) {
        nextErrors[group.id] = `Please select at least ${minReq} option${
          minReq > 1 ? "s" : ""
        } for ${group.name}.`;
      }
    });

    if (Object.keys(nextErrors).length > 0) {
      setValidationErrors(nextErrors);
      pushToast({
        title: "Selection required",
        description: Object.values(nextErrors)[0],
        tone: "warning",
      });
      return;
    }

    setIsSubmitting(true);
    await new Promise((r) => setTimeout(r, 140));

    addItem(item, quantity, {
      selectedSize,
      selectedAddons: allAddons,
      specialNote: specialNote.trim() || undefined,
    });

    pushToast({
      title: `Added ${quantity}× ${item.name}`,
      description: `${selectedSize?.label || "Standard"} • ${formatPrice(totalPrice)}`,
      tone: "success",
    });

    setIsSubmitting(false);
    setJustAdded(true);
    setTimeout(() => {
      onClose();
    }, 280);
  };

  // Prevent accidental backdrop close if guest has customized the dish or typed kitchen notes
  const hasUnsavedCustomizations =
    selectedAddons.length > 0 ||
    groupAddonSelections.length > 0 ||
    specialNote.trim().length > 0;

  const handleBackdropClick = () => {
    if (isSubmitting) return;
    if (hasUnsavedCustomizations) {
      pushToast({
        title: "Unsaved customisations",
        description: "Click the × button to discard or tap Add to Order.",
        tone: "warning",
      });
      return;
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {initialItem && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleBackdropClick}
            className="fixed inset-0 z-[80] bg-[#231410]/60 backdrop-blur-xs"
          />

          <motion.div
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.97, y: 12 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.97, y: 10 }
            }
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="desktop-product-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="fixed left-1/2 top-1/2 z-[85] flex h-[min(85vh,700px)] w-[92vw] max-w-[1020px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border border-[#C6A46A]/55 bg-[#F8F3EA] shadow-[0_32px_80px_-20px_rgba(32,18,14,0.5)]"
          >
            {/* LEFT COLUMN (~42%): Immersive Full-Height Product Photography */}
            <div className="w-[42%] shrink-0 border-r border-[#C6A46A]/45">
              <ProductImageGallery item={item} />
            </div>

            {/* RIGHT COLUMN (~58%): Independently Scrollable Details + Sticky Footer */}
            <div className="relative flex min-h-0 w-[58%] flex-1 flex-col bg-[#F8F3EA]">
              {/* Top Close Action */}
              <div className="flex shrink-0 items-center justify-between border-b border-[#C6A46A]/30 px-6 py-3 xl:px-7">
                <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#76233D]">
                  Brew &amp; Bite • Tasting Notes &amp; Customisation
                </span>
                <button
                  type="button"
                  onClick={() => !isSubmitting && onClose()}
                  aria-label="Close product customisation modal"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#C6A46A]/45 bg-white text-[#39231C] transition-colors hover:border-[#76233D] hover:text-[#76233D] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable Content Region */}
              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 space-y-5 xl:px-7">
                {apiError ? (
                  <ErrorState
                    message={apiError}
                    onRetry={() => {
                      setApiError(null);
                    }}
                  />
                ) : (
                  <>
                    <ProductInformation item={item} />

                    <ProductSizeSelector
                      sizes={item.sizes}
                      selectedSize={selectedSize}
                      onSelectSize={setSelectedSize}
                    />

                    <ProductCustomisationGroups
                      groups={item.customizationGroups}
                      selectedByGroup={selectedByGroup}
                      validationErrors={validationErrors}
                      onToggleOption={handleToggleGroupOption}
                    />

                    <ProductAddonSelector
                      addons={item.addons}
                      selectedAddons={selectedAddons}
                      onToggleAddon={toggleAddon}
                    />

                    <KitchenInstructions
                      value={specialNote}
                      onChange={setSpecialNote}
                    />

                    <RecommendedPairings currentItem={item} />

                    <ProductNutrition nutrition={item.nutrition} />
                  </>
                )}
              </div>

              {/* Fixed Sticky Ordering Footer */}
              <ProductOrderingFooter
                quantity={quantity}
                totalPrice={totalPrice}
                isAvailable={isAvailable}
                isSubmitting={isSubmitting}
                justAdded={justAdded}
                onDecrement={() => setQuantity((q) => Math.max(1, q - 1))}
                onIncrement={() => setQuantity((q) => q + 1)}
                onAdd={handleAddToOrder}
              />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
