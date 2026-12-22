"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  CartItem,
  CartItemCustomization,
  CartTotals,
  Coupon,
  DiningMode,
  MenuItem,
} from "@/types";
import { generateCartItemKey } from "@/lib/utils";

const TAX_RATE = 0.05; // 5% Indian restaurant GST placeholder
const DELIVERY_CHARGE = 49; // ₹49 flat delivery charge placeholder when delivery mode is chosen

interface CartState {
  items: CartItem[];
  appliedCoupon: Coupon | null;
  diningMode: DiningMode;
  lastAddedAt: number;
  addItem: (
    menuItem: MenuItem,
    quantity?: number,
    customization?: CartItemCustomization
  ) => void;
  removeItem: (cartItemKey: string) => void;
  updateQuantity: (cartItemKey: string, quantity: number) => void;
  clearCart: () => void;
  applyCoupon: (coupon: Coupon) => void;
  removeCoupon: () => void;
  setDiningMode: (mode: DiningMode) => void;
}

function computeUnitPrice(
  menuItem: MenuItem,
  customization: CartItemCustomization
): number {
  const sizeDelta = customization.selectedSize?.priceDelta ?? 0;
  const addonsTotal = customization.selectedAddons.reduce(
    (sum, addon) => sum + addon.price,
    0
  );
  return Number((menuItem.price + sizeDelta + addonsTotal).toFixed(2));
}

export function calculateCartTotals(
  items: CartItem[],
  appliedCoupon: Coupon | null,
  diningMode: DiningMode
): CartTotals {
  const subtotal = Number(
    items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
  );
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  let discountAmount = 0;
  if (appliedCoupon && subtotal >= appliedCoupon.minOrderAmount) {
    if (appliedCoupon.discountType === "percentage") {
      discountAmount = (subtotal * appliedCoupon.discountValue) / 100;
      if (appliedCoupon.maxDiscountAmount) {
        discountAmount = Math.min(discountAmount, appliedCoupon.maxDiscountAmount);
      }
    } else {
      discountAmount = appliedCoupon.discountValue;
    }
    discountAmount = Math.min(Number(discountAmount.toFixed(2)), subtotal);
  }

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = Number((taxableAmount * TAX_RATE).toFixed(2));
  const deliveryFee =
    diningMode === "delivery" && items.length > 0 ? DELIVERY_CHARGE : 0;
  const total = Number(
    (taxableAmount + taxAmount + deliveryFee).toFixed(2)
  );

  return {
    subtotal,
    discountAmount,
    taxAmount,
    deliveryFee,
    total,
    itemCount,
  };
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      appliedCoupon: null,
      diningMode: "dine_in",
      lastAddedAt: 0,

      addItem: (menuItem, quantity = 1, customization) => {
        const resolvedCustomization: CartItemCustomization = customization ?? {
          selectedSize: menuItem.sizes?.[0],
          selectedAddons: [],
          specialNote: "",
        };

        const cartItemKey = generateCartItemKey(
          menuItem.id,
          resolvedCustomization.selectedSize?.id,
          resolvedCustomization.selectedAddons.map((a) => a.id),
          resolvedCustomization.specialNote
        );

        const unitPrice = computeUnitPrice(menuItem, resolvedCustomization);
        const existingItems = get().items;
        const existingIndex = existingItems.findIndex(
          (item) => item.cartItemKey === cartItemKey
        );

        let nextItems: CartItem[];
        if (existingIndex >= 0) {
          nextItems = existingItems.map((item, idx) => {
            if (idx !== existingIndex) return item;
            const nextQty = item.quantity + quantity;
            return {
              ...item,
              quantity: nextQty,
              lineTotal: Number((item.unitPrice * nextQty).toFixed(2)),
            };
          });
        } else {
          const newItem: CartItem = {
            cartItemKey,
            menuItem,
            quantity,
            customization: resolvedCustomization,
            unitPrice,
            lineTotal: Number((unitPrice * quantity).toFixed(2)),
          };
          nextItems = [...existingItems, newItem];
        }

        set({
          items: nextItems,
          lastAddedAt: Date.now(),
        });
      },

      removeItem: (cartItemKey) => {
        set((state) => ({
          items: state.items.filter((item) => item.cartItemKey !== cartItemKey),
        }));
      },

      updateQuantity: (cartItemKey, quantity) => {
        if (quantity <= 0) {
          get().removeItem(cartItemKey);
          return;
        }
        set((state) => ({
          items: state.items.map((item) =>
            item.cartItemKey === cartItemKey
              ? {
                  ...item,
                  quantity,
                  lineTotal: Number((item.unitPrice * quantity).toFixed(2)),
                }
              : item
          ),
        }));
      },

      clearCart: () => {
        set({ items: [], appliedCoupon: null });
      },

      applyCoupon: (coupon) => {
        set({ appliedCoupon: coupon });
      },

      removeCoupon: () => {
        set({ appliedCoupon: null });
      },

      setDiningMode: (diningMode) => {
        set({ diningMode });
      },
    }),
    {
      name: "brew-bite-cart-v2-inr",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        appliedCoupon: state.appliedCoupon,
        diningMode: state.diningMode,
      }),
    }
  )
);
