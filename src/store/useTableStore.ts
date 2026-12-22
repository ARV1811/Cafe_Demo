"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { DiningSession, Order, Table } from "@/types";

interface TableState {
  tableNumber: string | null;
  tableDetails: Table | null;
  activeSession: DiningSession | null;
  lastPlacedOrder: Order | null;
  isQrSession: boolean;
  waiterMode: boolean;
  setTableSession: (
    tableNumber: string,
    details?: Table | null,
    isQrSession?: boolean,
    activeSession?: DiningSession | null
  ) => void;
  setActiveSession: (session: DiningSession | null) => void;
  setLastPlacedOrder: (order: Order | null) => void;
  setWaiterMode: (waiterMode: boolean) => void;
  clearTableSession: () => void;
}

export const useTableStore = create<TableState>()(
  persist(
    (set) => ({
      tableNumber: null,
      tableDetails: null,
      activeSession: null,
      lastPlacedOrder: null,
      isQrSession: false,
      waiterMode: false,

      setTableSession: (
        tableNumber,
        details = null,
        isQrSession = true,
        activeSession = null
      ) => {
        set({
          tableNumber: tableNumber.trim().toUpperCase(),
          tableDetails: details,
          isQrSession,
          activeSession,
        });
      },

      setActiveSession: (activeSession) => set({ activeSession }),

      setLastPlacedOrder: (lastPlacedOrder) => set({ lastPlacedOrder }),

      setWaiterMode: (waiterMode) => set({ waiterMode }),

      clearTableSession: () => {
        set({
          tableNumber: null,
          tableDetails: null,
          activeSession: null,
          lastPlacedOrder: null,
          isQrSession: false,
          waiterMode: false,
        });
      },
    }),
    {
      name: "brew-bite-table-v2",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        tableNumber: state.tableNumber,
        tableDetails: state.tableDetails,
        activeSession: state.activeSession,
        isQrSession: state.isQrSession,
      }),
    }
  )
);
