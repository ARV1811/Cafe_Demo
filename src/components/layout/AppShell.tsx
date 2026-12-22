"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/navbar/Navbar";
import { MobileDrawer } from "@/components/navbar/MobileDrawer";
import { SearchModal } from "@/components/navbar/SearchModal";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { FoodDetailModal } from "@/components/menu/FoodDetailModal";
import { TableSelectorModal } from "@/components/qr-order/TableSelectorModal";
import { ToastContainer } from "@/components/ui";
import { useTableStore } from "@/store";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStandaloneStudio =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/forgot-password");
  const tableNumber = useTableStore((s) => s.tableNumber);
  const isQrSession = useTableStore((s) => s.isQrSession);
  const isQrFocusedMode = Boolean(isQrSession && tableNumber);

  if (isStandaloneStudio) {
    return (
      <div className="min-h-screen bg-[#FFF0E5]/55 text-[#362019]">
        {children}
        <ToastContainer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFBF7] text-[#362019]">
      <Navbar />
      <main className="flex-1">{children}</main>
      {isQrFocusedMode ? (
        <footer className="border-t border-[#362019]/10 bg-[#FFF0E5]/60 pb-24 pt-5 text-center text-xs text-[#6E5248] md:pb-6">
          Serving <strong className="text-[#7C1835]">Table {tableNumber}</strong> • Brew &amp; Bite Cafe
        </footer>
      ) : (
        <Footer />
      )}
      <MobileBottomNav />

      {/* Interactive Overlays */}
      {!isQrFocusedMode && <MobileDrawer />}
      <SearchModal />
      <CartDrawer />
      <FoodDetailModal />
      <TableSelectorModal />
      <ToastContainer />
    </div>
  );
}
