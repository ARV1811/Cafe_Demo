"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ChefHat,
  Plus,
  QrCode,
  Receipt,
  ShoppingBag,
  X,
} from "lucide-react";
import { useCartStore, useTableStore, useUIStore } from "@/store";
import { useTableSession } from "@/features/table-order/useTableSession";
import { cafeRepository } from "@/repositories/cafeRepository";
import { formatPrice } from "@/lib/formatters";
import { Button, EmptyState } from "@/components/ui";
import { CartItemRow } from "./CartItemRow";
import { CouponBox } from "./CouponBox";
import { CartSummary } from "./CartSummary";

function CartDrawerInner() {
  const isOpen = useUIStore((s) => s.isCartOpen);
  const closeCart = useUIStore((s) => s.closeCart);

  const items = useCartStore((s) => s.items);
  const diningMode = useCartStore((s) => s.diningMode);
  const tableNumber = useTableStore((s) => s.tableNumber);
  const activeSession = useTableStore((s) => s.activeSession);
  const waiterMode = useTableStore((s) => s.waiterMode);

  const { placeDineInOrder, placingOrder, sessionBill } = useTableSession();
  const [kitchenNote, setKitchenNote] = useState("");

  const isDineInSession = Boolean(tableNumber && diningMode === "dine_in");
  const existingOrdersCount =
    sessionBill?.orderCount ?? activeSession?.orderIds.length ?? 0;

  const handleSendToKitchen = async () => {
    const order = await placeDineInOrder(kitchenNote);
    if (order) {
      setKitchenNote("");
      closeCart();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-[80] bg-[#362019]/45 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
            aria-label="Shopping Cart"
            className="fixed inset-y-0 right-0 z-[85] flex h-[100dvh] w-full flex-col bg-[#FFFBF7] shadow-editorial sm:max-w-md"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#362019]/10 px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#362019]">
                  {waiterMode
                    ? "Waiter Assisted Plate"
                    : isDineInSession
                      ? "Current Table Plate"
                      : "Your Table Order"}
                </h2>
                {tableNumber ? (
                  <p className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C1835]">
                    <QrCode className="h-3.5 w-3.5" />
                    Table {tableNumber}
                    {activeSession
                      ? ` • Session #${activeSession.sessionCode}`
                      : ""}
                  </p>
                ) : (
                  <p className="text-xs text-[#6E5248]">
                    Freshly prepared to order
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close cart drawer"
                className="rounded-full p-2 text-[#362019] hover:bg-[#FFF0E5] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-5">
              {items.length === 0 ? (
                <div className="py-10 space-y-4">
                  <EmptyState
                    icon={<ShoppingBag className="h-6 w-6" />}
                    title="Your current plate is empty"
                    description={
                      isDineInSession && existingOrdersCount > 0
                        ? `You already have ${existingOrdersCount} order(s) in this session. Add more dishes or complete dining to pay.`
                        : "Explore wood-fired pizzas, handmade pastas, brioche burgers, and specialty brews."
                    }
                    actionLabel="Continue Ordering"
                    onAction={closeCart}
                  />
                  {isDineInSession && existingOrdersCount > 0 && activeSession && (
                    <Link
                      href={`/billing?session=${encodeURIComponent(activeSession.id)}`}
                      onClick={closeCart}
                      className="block"
                    >
                      <Button variant="secondary" size="lg" className="w-full">
                        <Receipt className="h-4 w-4" />
                        Complete Dining &amp; Pay Bill
                      </Button>
                    </Link>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <AnimatePresence mode="popLayout">
                    {items.map((item) => (
                      <CartItemRow key={item.cartItemKey} item={item} />
                    ))}
                  </AnimatePresence>

                  {isDineInSession && (
                    <div>
                      <label className="text-[11px] font-semibold uppercase tracking-widest text-[#6E5248]">
                        Kitchen Note for This Order (Optional)
                      </label>
                      <input
                        type="text"
                        value={kitchenNote}
                        onChange={(e) => setKitchenNote(e.target.value)}
                        placeholder="Allergies, spice level, serve together..."
                        className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs text-[#362019] focus:border-[#7C1835] focus:outline-none"
                      />
                    </div>
                  )}

                  {(() => {
                    const pairings = cafeRepository
                      .getSnapshot()
                      .menuItems.filter(
                        (m) =>
                          m.publishStatus === "published" &&
                          m.availabilityStatus === "available" &&
                          !items.some((i) => i.menuItem.id === m.id)
                      )
                      .slice(0, 2);

                    if (pairings.length === 0) return null;

                    return (
                      <div className="rounded-2xl border border-[#362019]/10 bg-[#FFFBF7] p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7C1835]">
                          Frequently Ordered Together
                        </p>
                        <div className="mt-2 grid grid-cols-1 gap-2">
                          {pairings.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-2.5 rounded-xl border border-[#362019]/10 bg-white px-2.5 py-2"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-[#362019]">
                                  {item.name}
                                </p>
                                <p className="text-[11px] font-medium text-[#7C1835]">
                                  {formatPrice(item.price)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  useCartStore.getState().addItem(item, 1, {
                                    selectedSize: item.sizes?.[0],
                                    selectedAddons: [],
                                  });
                                  useUIStore.getState().pushToast({
                                    tone: "success",
                                    title: "Added pairing",
                                    description: `${item.name} added to cart`,
                                  });
                                }}
                                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF0E5] px-2.5 py-1 text-[11px] font-semibold text-[#7C1835] transition-colors hover:bg-[#7C1835] hover:text-white"
                              >
                                <Plus className="h-3 w-3" />
                                Add
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  <CouponBox />
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t border-[#362019]/10 bg-[#FFF0E5]/55 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-3">
                <CartSummary />
                {isDineInSession ? (
                  <div className="space-y-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="lg"
                      disabled={placingOrder}
                      onClick={handleSendToKitchen}
                      className="w-full"
                    >
                      <ChefHat className="h-4 w-4" />
                      {placingOrder
                        ? "Sending to Kitchen..."
                        : waiterMode
                          ? "Send Waiter Order to Kitchen"
                          : "Place Order to Kitchen (Pay Later)"}
                    </Button>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={closeCart}
                        className="text-xs font-semibold text-[#362019] hover:text-[#7C1835] underline cursor-pointer"
                      >
                        Continue Ordering
                      </button>
                      {existingOrdersCount > 0 && activeSession && (
                        <Link
                          href={`/billing?session=${encodeURIComponent(activeSession.id)}`}
                          onClick={closeCart}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C1835] hover:underline"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          Complete Dining &amp; Pay Bill
                        </Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link href="/cart" onClick={closeCart} className="block">
                      <Button variant="outline" size="md" className="w-full">
                        View Cart
                      </Button>
                    </Link>
                    <Link href="/checkout" onClick={closeCart} className="block">
                      <Button variant="primary" size="md" className="w-full">
                        Checkout
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function CartDrawer() {
  return (
    <Suspense fallback={null}>
      <CartDrawerInner />
    </Suspense>
  );
}
