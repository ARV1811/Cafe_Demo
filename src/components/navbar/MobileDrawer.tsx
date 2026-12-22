"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Coffee, QrCode, ShoppingBag, X } from "lucide-react";
import { useTableStore, useUIStore } from "@/store";
import { Button } from "@/components/ui";

const MOBILE_LINKS = [
  { label: "Home", href: "/" },
  { label: "Browse Menu", href: "/menu" },
  { label: "Special Offers", href: "/#offers" },
  { label: "Our Story", href: "/#about" },
  { label: "Contact & Hours", href: "/#contact" },
  { label: "Shopping Cart", href: "/cart" },
  { label: "Track Order", href: "/orders" },
  { label: "Owner Admin Panel", href: "/admin" },
];

export function MobileDrawer() {
  const isOpen = useUIStore((s) => s.isMobileDrawerOpen);
  const closeDrawer = useUIStore((s) => s.closeMobileDrawer);
  const openTableModal = useUIStore((s) => s.openTableModal);
  const tableNumber = useTableStore((s) => s.tableNumber);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 z-[70] bg-[#362019]/40 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed inset-y-0 right-0 z-[75] flex w-[84%] max-w-sm flex-col justify-between bg-[#FFFBF7] p-6 shadow-editorial"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#362019]/10 pb-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#7C1835] text-[#FFFBF7]">
                    <Coffee className="h-4 w-4" />
                  </span>
                  <span className="font-display text-lg font-bold text-[#362019]">
                    Brew &amp; Bite{" "}
                    <span className="font-script text-xl font-normal text-[#7C1835]">
                      Cafe
                    </span>
                  </span>
                </div>
                <button
                  onClick={closeDrawer}
                  aria-label="Close navigation drawer"
                  className="rounded-full p-2 text-[#362019] hover:bg-[#FFF0E5] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-5 rounded-2xl border border-[#7C1835]/15 bg-[#FFF0E5] p-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#7C1835]">
                    <QrCode className="h-4 w-4" />
                    <span>
                      {tableNumber
                        ? `Dining at Table ${tableNumber}`
                        : "Dine-in QR Table Ordering"}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      closeDrawer();
                      openTableModal();
                    }}
                    className="text-xs font-semibold underline text-[#7C1835] cursor-pointer"
                  >
                    {tableNumber ? "Change" : "Select"}
                  </button>
                </div>
              </div>

              <nav className="mt-6 flex flex-col gap-1.5">
                {MOBILE_LINKS.map((item, idx) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * idx }}
                  >
                    <Link
                      href={item.href}
                      onClick={closeDrawer}
                      className="flex items-center justify-between rounded-2xl px-4 py-3 text-base font-medium text-[#362019] transition-colors hover:bg-[#FFF0E5] hover:text-[#7C1835]"
                    >
                      <span>{item.label}</span>
                    </Link>
                  </motion.div>
                ))}
              </nav>
            </div>

            <div className="space-y-3 border-t border-[#362019]/10 pt-4">
              <Link href="/menu" onClick={closeDrawer} className="block">
                <Button variant="primary" size="lg" className="w-full">
                  <ShoppingBag className="h-4 w-4" />
                  Order Now
                </Button>
              </Link>
              <p className="text-center text-xs text-[#6E5248]">
                Eat Well. Live Better. • Open Daily 8 AM – 11 PM
              </p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
