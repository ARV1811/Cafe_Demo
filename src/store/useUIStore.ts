"use client";

import { create } from "zustand";
import { MenuItem } from "@/types";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: "burgundy" | "success" | "warning";
}

interface UIState {
  isCartOpen: boolean;
  isSearchOpen: boolean;
  isMobileDrawerOpen: boolean;
  isTableModalOpen: boolean;
  selectedFoodItem: MenuItem | null;
  toasts: ToastMessage[];
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  openSearch: () => void;
  closeSearch: () => void;
  openMobileDrawer: () => void;
  closeMobileDrawer: () => void;
  openTableModal: () => void;
  closeTableModal: () => void;
  openFoodDetail: (item: MenuItem) => void;
  closeFoodDetail: () => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isCartOpen: false,
  isSearchOpen: false,
  isMobileDrawerOpen: false,
  isTableModalOpen: false,
  selectedFoodItem: null,
  toasts: [],

  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
  toggleCart: () => set((s) => ({ isCartOpen: !s.isCartOpen })),

  openSearch: () => set({ isSearchOpen: true }),
  closeSearch: () => set({ isSearchOpen: false }),

  openMobileDrawer: () => set({ isMobileDrawerOpen: true }),
  closeMobileDrawer: () => set({ isMobileDrawerOpen: false }),

  openTableModal: () => set({ isTableModalOpen: true }),
  closeTableModal: () => set({ isTableModalOpen: false }),

  openFoodDetail: (item) => set({ selectedFoodItem: item }),
  closeFoodDetail: () => set({ selectedFoodItem: null }),

  pushToast: (toast) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-2), { ...toast, id }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 3200);
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));
