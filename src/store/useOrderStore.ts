"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { Order } from "@/types";

interface OrderState {
  activeOrder: Order | null;
  recentOrders: Order[];
  setActiveOrder: (order: Order) => void;
  updateActiveOrder: (order: Order) => void;
}

export const useOrderStore = create<OrderState>()(
  persist(
    (set) => ({
      activeOrder: null,
      recentOrders: [],

      setActiveOrder: (order) =>
        set((state) => ({
          activeOrder: order,
          recentOrders: [
            order,
            ...state.recentOrders.filter((o) => o.id !== order.id),
          ].slice(0, 6),
        })),

      updateActiveOrder: (order) =>
        set((state) => ({
          activeOrder:
            state.activeOrder?.id === order.id ? order : state.activeOrder,
          recentOrders: state.recentOrders.map((o) =>
            o.id === order.id ? order : o
          ),
        })),
    }),
    {
      name: "brew-bite-orders-v1",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
