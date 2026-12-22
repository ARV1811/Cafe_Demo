"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ChefHat,
  ExternalLink,
  Minus,
  Plus,
  QrCode,
  Save,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { cafeRepository } from "@/repositories/cafeRepository";
import {
  diningSessionService,
  staffService,
  tableService,
} from "@/services";
import { waiterService } from "@/services/waiterService";
import {
  DiningSession,
  MenuCategory,
  MenuItem,
  MenuItemAddon,
  MenuItemSize,
  Order,
  StaffMember,
  Table,
} from "@/types";
import { useUIStore } from "@/store";
import { useWaiterWorkspaceStore } from "@/store/useWaiterWorkspaceStore";
import { formatPrice } from "@/lib/formatters";
import { Badge, Button, VegIndicator } from "@/components/ui";
import { cn } from "@/lib/utils";

interface PosDraftLine {
  lineKey: string;
  menuItem: MenuItem;
  quantity: number;
  selectedSize?: MenuItemSize;
  selectedAddons: MenuItemAddon[];
  specialNote?: string;
  unitPrice: number;
}

const DRAFT_STORAGE_KEY = "brew_bite_waiter_pos_drafts_v1";

function WaiterPosInner() {
  const searchParams = useSearchParams();
  const initialTableParam = searchParams.get("table")?.toUpperCase() || "";

  const pushToast = useUIStore((s) => s.pushToast);
  const activeWaiterId = useWaiterWorkspaceStore((s) => s.activeWaiterId);

  const [tables, setTables] = useState<Table[]>([]);
  const [waiters, setWaiters] = useState<StaffMember[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [selectedTableNumber, setSelectedTableNumber] = useState<string>("");
  const [activeSession, setActiveSession] = useState<DiningSession | null>(
    null
  );
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [cartLines, setCartLines] = useState<PosDraftLine[]>([]);
  const [orderInstructions, setOrderInstructions] = useState("");
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmittedOrder, setLastSubmittedOrder] = useState<Order | null>(
    null
  );

  // Customization modal state
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [editingLineKey, setEditingLineKey] = useState<string | null>(null);
  const [pickedSize, setPickedSize] = useState<MenuItemSize | undefined>(
    undefined
  );
  const [pickedAddons, setPickedAddons] = useState<MenuItemAddon[]>([]);
  const [pickedSpice, setPickedSpice] = useState("Medium");
  const [pickedNotes, setPickedNotes] = useState("");

  const loadCatalogue = useCallback(async () => {
    const snap = cafeRepository.getSnapshot();
    setMenuItems(snap.menuItems.filter((m) => m.publishStatus === "published"));
    setCategories(snap.categories);

    const [tRes, sRes] = await Promise.all([
      tableService.getTables(),
      staffService.getStaff(),
    ]);
    setTables(tRes.data.filter((t) => t.isActive));
    setWaiters(sRes.data.filter((m) => m.role === "waiter" && m.isActive));

    setSelectedTableNumber((prev) => {
      if (prev) return prev;
      if (initialTableParam) return initialTableParam;
      return tRes.data[0]?.tableNumber ?? "T01";
    });
  }, [initialTableParam]);

  useEffect(() => {
    loadCatalogue();
    return cafeRepository.subscribe(loadCatalogue);
  }, [loadCatalogue]);

  // Load or preserve draft + load active dining session whenever table changes
  useEffect(() => {
    if (!selectedTableNumber) return;
    let cancelled = false;

    const loadSessionAndDraft = async () => {
      const res = await diningSessionService.getActiveSession(
        selectedTableNumber
      );
      if (!cancelled) {
        setActiveSession(res.data);
      }

      if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
          const allDrafts = raw ? JSON.parse(raw) : {};
          const saved = allDrafts[selectedTableNumber];
          if (!cancelled && Array.isArray(saved)) {
            setCartLines(saved);
          } else if (!cancelled) {
            setCartLines([]);
          }
        } catch {
          if (!cancelled) setCartLines([]);
        }
      }
    };

    loadSessionAndDraft();
    return () => {
      cancelled = true;
    };
  }, [selectedTableNumber]);

  const currentWaiter = useMemo(() => {
    if (activeWaiterId === "all") return waiters[0] ?? null;
    return waiters.find((w) => w.id === activeWaiterId) ?? waiters[0] ?? null;
  }, [activeWaiterId, waiters]);

  const filteredMenu = useMemo(() => {
    return menuItems.filter((m) => {
      const catOk =
        selectedCategory === "all" || m.category === selectedCategory;
      const searchOk =
        !search.trim() ||
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.description.toLowerCase().includes(search.toLowerCase());
      return catOk && searchOk;
    });
  }, [menuItems, selectedCategory, search]);

  const totals = useMemo(() => {
    const subtotal = cartLines.reduce(
      (sum, l) => sum + l.unitPrice * l.quantity,
      0
    );
    const taxRate = cafeRepository.getSnapshot().settings.taxRatePercent ?? 5;
    const taxAmount = Math.round(subtotal * (taxRate / 100));
    return {
      itemCount: cartLines.reduce((sum, l) => sum + l.quantity, 0),
      subtotal,
      taxAmount,
      totalAmount: subtotal + taxAmount,
    };
  }, [cartLines]);

  const saveDraftToStorage = (nextLines: PosDraftLine[]) => {
    if (typeof window === "undefined" || !selectedTableNumber) return;
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      const allDrafts = raw ? JSON.parse(raw) : {};
      allDrafts[selectedTableNumber] = nextLines;
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(allDrafts));
    } catch {
      // Ignore storage quota restrictions
    }
  };

  const openCustomizationModal = (item: MenuItem, existingLine?: PosDraftLine) => {
    setCustomizingItem(item);
    setEditingLineKey(existingLine?.lineKey ?? null);
    setPickedSize(existingLine?.selectedSize ?? item.sizes?.[0]);
    setPickedAddons(existingLine?.selectedAddons ?? []);
    setPickedSpice("Medium");
    setPickedNotes(existingLine?.specialNote ?? "");
  };

  const quickAddDish = (item: MenuItem) => {
    if (item.availabilityStatus !== "available") return;
    const defaultSize = item.sizes?.[0];
    const unitPrice = item.price + (defaultSize?.priceDelta ?? 0);
    const key = `${item.id}_${defaultSize?.id ?? "std"}`;

    setCartLines((prev) => {
      const idx = prev.findIndex((l) => l.lineKey === key);
      const next =
        idx >= 0
          ? prev.map((l, i) =>
              i === idx ? { ...l, quantity: l.quantity + 1 } : l
            )
          : [
              ...prev,
              {
                lineKey: key,
                menuItem: item,
                quantity: 1,
                selectedSize: defaultSize,
                selectedAddons: [],
                unitPrice,
              },
            ];
      saveDraftToStorage(next);
      return next;
    });
  };

  const handleSaveCustomLine = () => {
    if (!customizingItem) return;
    const addonTotal = pickedAddons.reduce((s, a) => s + a.price, 0);
    const unitPrice =
      customizingItem.price + (pickedSize?.priceDelta ?? 0) + addonTotal;
    const combinedNote = [
      pickedSpice ? `Spice: ${pickedSpice}` : "",
      pickedNotes.trim(),
    ]
      .filter(Boolean)
      .join(" • ");

    const newKey =
      editingLineKey ??
      `${customizingItem.id}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;

    const line: PosDraftLine = {
      lineKey: newKey,
      menuItem: customizingItem,
      quantity:
        editingLineKey
          ? cartLines.find((l) => l.lineKey === editingLineKey)?.quantity ?? 1
          : 1,
      selectedSize: pickedSize,
      selectedAddons: pickedAddons,
      specialNote: combinedNote || undefined,
      unitPrice,
    };

    setCartLines((prev) => {
      const next = editingLineKey
        ? prev.map((l) => (l.lineKey === editingLineKey ? line : l))
        : [...prev, line];
      saveDraftToStorage(next);
      return next;
    });

    setCustomizingItem(null);
    setEditingLineKey(null);
  };

  const handleUpdateQty = (lineKey: string, delta: number) => {
    setCartLines((prev) => {
      const next = prev
        .map((l) =>
          l.lineKey === lineKey ? { ...l, quantity: l.quantity + delta } : l
        )
        .filter((l) => l.quantity > 0);
      saveDraftToStorage(next);
      return next;
    });
  };

  const handleSubmitOrderToKitchen = async () => {
    if (!selectedTableNumber || cartLines.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      const result = await waiterService.submitTableOrder({
        items: cartLines.map((l) => ({
          menuItemId: l.menuItem.id,
          name: l.menuItem.name,
          image: l.menuItem.image,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          lineTotal: l.unitPrice * l.quantity,
          customization: {
            selectedSize: l.selectedSize,
            selectedAddons: l.selectedAddons,
            specialNote: l.specialNote,
          },
        })),
        diningMode: "dine_in",
        tableNumber: selectedTableNumber,
        diningSessionId: activeSession?.id,
        customer: {
          name:
            activeSession?.guestName || `Table ${selectedTableNumber} Guest`,
          phone: activeSession?.guestPhone || "",
        },
        paymentMethod: "upi",
        orderInstructions: orderInstructions.trim() || undefined,
        createdByRole: "waiter",
        createdByWaiterId: currentWaiter?.id,
        createdByWaiterName: currentWaiter?.name ?? "Waiter",
        idempotencyKey: `pos_${selectedTableNumber}_${Date.now()}`,
        subtotal: totals.subtotal,
        discountAmount: 0,
        taxAmount: totals.taxAmount,
        deliveryFee: 0,
        totalAmount: totals.totalAmount,
      });

      setLastSubmittedOrder(result.order);
      if (result.session) setActiveSession(result.session);
      setCartLines([]);
      saveDraftToStorage([]);
      setOrderInstructions("");
      setMobileCartOpen(false);

      pushToast({
        title: `Order #${result.order.orderNumber} Sent to Kitchen`,
        description: `Attached to Table ${selectedTableNumber} session #${
          result.session?.sessionCode ?? "active"
        }.`,
        tone: "success",
      });
    } catch (err) {
      pushToast({
        title: "Order submission failed",
        description: err instanceof Error ? err.message : "Please retry.",
        tone: "warning",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const cartPanel = (
    <div className="flex h-full flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-[#362019]/10 pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7D1838]">
              Table {selectedTableNumber} Order Ticket
            </p>
            <p className="text-xs text-[#6E5248]">
              {activeSession
                ? `Existing Session #${activeSession.sessionCode}`
                : "Starts active table session automatically"}
            </p>
          </div>
          <span className="rounded-full bg-[#FCEBDD] px-2.5 py-0.5 text-xs font-bold text-[#7D1838]">
            {totals.itemCount} items
          </span>
        </div>

        {cartLines.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#362019]/15 bg-[#F7EFE7]/60 p-6 text-center text-xs text-[#6E5248]">
            Tap dishes from the menu to build an order for Table{" "}
            {selectedTableNumber}.
          </div>
        ) : (
          <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
            {cartLines.map((line) => (
              <div
                key={line.lineKey}
                className="rounded-2xl border border-[#362019]/10 bg-white p-3 text-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#39251F]">
                      {line.menuItem.name}
                    </p>
                    <p className="text-[11px] text-[#6E5248]">
                      {formatPrice(line.unitPrice)} each
                      {line.selectedSize ? ` • ${line.selectedSize.label}` : ""}
                      {line.selectedAddons.length > 0
                        ? ` • +${line.selectedAddons
                            .map((a) => a.label)
                            .join(", ")}`
                        : ""}
                    </p>
                    {line.specialNote && (
                      <p className="mt-0.5 text-[11px] font-medium text-[#7D1838]">
                        Note: {line.specialNote}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUpdateQty(line.lineKey, -line.quantity)}
                    aria-label="Remove item"
                    className="rounded-full p-1 text-[#6E5248] hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#362019]/15 bg-[#F7EFE7] px-2 py-1">
                    <button
                      type="button"
                      onClick={() => handleUpdateQty(line.lineKey, -1)}
                      className="rounded-full p-0.5 hover:bg-white cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-4 text-center font-bold">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateQty(line.lineKey, 1)}
                      className="rounded-full p-0.5 hover:bg-white cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => openCustomizationModal(line.menuItem, line)}
                    className="text-[11px] font-semibold text-[#7D1838] hover:underline cursor-pointer"
                  >
                    Customize
                  </button>

                  <span className="font-bold text-[#39251F]">
                    {formatPrice(line.unitPrice * line.quantity)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div>
          <label className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5248]">
            Kitchen Note (Optional)
          </label>
          <input
            type="text"
            value={orderInstructions}
            onChange={(e) => setOrderInstructions(e.target.value)}
            placeholder="Allergies, coursing, table preference..."
            className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs text-[#39251F] focus:border-[#7D1838] focus:outline-none"
          />
        </div>
      </div>

      <div className="border-t border-[#362019]/10 pt-3 space-y-3">
        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-[#6E5248]">
            <span>Subtotal</span>
            <span>{formatPrice(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#6E5248]">
            <span>GST</span>
            <span>{formatPrice(totals.taxAmount)}</span>
          </div>
          <div className="flex justify-between text-base font-bold text-[#7D1838]">
            <span>Order Total</span>
            <span>{formatPrice(totals.totalAmount)}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={cartLines.length === 0}
            onClick={() => {
              saveDraftToStorage(cartLines);
              pushToast({
                title: `Draft saved for Table ${selectedTableNumber}`,
                tone: "success",
              });
            }}
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={cartLines.length === 0 || submitting}
            onClick={handleSubmitOrderToKitchen}
          >
            <ChefHat className="h-4 w-4" />
            {submitting ? "Sending..." : "Send Kitchen"}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Header & Table Selector */}
      <div className="flex flex-col gap-3 rounded-3xl border border-[#362019]/10 bg-[#FFF9F3] p-5 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7D1838]">
            Mobile-First Waiter POS
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#39251F] sm:text-3xl">
            Take{" "}
            <span className="font-script font-normal text-[#7D1838]">
              Order
            </span>
          </h1>
          <p className="mt-0.5 text-xs text-[#6E5248] sm:text-sm">
            Uses shared cafe menu &amp; consolidated dining sessions—never creates duplicate bills.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-full border border-[#362019]/15 bg-[#F7EFE7] px-3 py-1.5">
            <QrCode className="h-4 w-4 text-[#7D1838]" />
            <select
              aria-label="Select dining table"
              value={selectedTableNumber}
              onChange={(e) => setSelectedTableNumber(e.target.value)}
              className="bg-transparent text-xs font-bold text-[#39251F] focus:outline-none cursor-pointer"
            >
              {tables.map((t) => (
                <option key={t.id} value={t.tableNumber}>
                  Table {t.tableNumber} • {t.zone}
                </option>
              ))}
            </select>
          </div>

          <Link
            href={`/menu?table=${encodeURIComponent(
              selectedTableNumber || "T12"
            )}&waiterMode=1`}
          >
            <Button type="button" variant="outline" size="sm">
              <ExternalLink className="h-3.5 w-3.5" />
              Customer Menu (Waiter Mode)
            </Button>
          </Link>
        </div>
      </div>

      {/* Submitted Order Confirmation Strip */}
      {lastSubmittedOrder && (
        <div className="flex flex-col gap-2 rounded-3xl border border-emerald-700/25 bg-emerald-50/85 p-4 text-emerald-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5 text-xs">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
            <div>
              <p className="font-bold">
                Ticket #{lastSubmittedOrder.orderNumber} • Sent to Kitchen (Table{" "}
                {lastSubmittedOrder.tableNumber})
              </p>
              <p className="text-[11px]">
                Lifecycle: Sent to Kitchen → Accepted → Preparing → Ready → Served
              </p>
            </div>
          </div>
          <Link href="/admin/waiter/tables">
            <Button type="button" variant="outline" size="sm">
              View Table Session
            </Button>
          </Link>
        </div>
      )}

      {/* Split Layout: Menu Left, POS Cart Right */}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {/* Search + Category Pills */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5248]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes, drinks, desserts..."
              className="w-full rounded-full border border-[#362019]/12 bg-[#FFF9F3] py-2.5 pl-11 pr-4 text-sm text-[#39251F] focus:border-[#7D1838] focus:outline-none"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer",
                selectedCategory === "all"
                  ? "bg-[#7D1838] text-[#FFF9F3]"
                  : "border border-[#362019]/12 bg-[#FFF9F3] text-[#39251F]"
              )}
            >
              All ({menuItems.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer",
                  selectedCategory === cat.id
                    ? "bg-[#7D1838] text-[#FFF9F3]"
                    : "border border-[#362019]/12 bg-[#FFF9F3] text-[#39251F]"
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Menu Grid */}
          <div className="grid gap-3 sm:grid-cols-2">
            {filteredMenu.map((item) => {
              const unavailable = item.availabilityStatus !== "available";
              return (
                <div
                  key={item.id}
                  className={cn(
                    "flex gap-3 rounded-3xl border border-[#362019]/10 bg-[#FFF9F3] p-3.5 shadow-card",
                    unavailable && "opacity-55"
                  )}
                >
                  <Image
                    src={item.image}
                    alt={item.name}
                    width={80}
                    height={80}
                    className="h-20 w-20 shrink-0 rounded-2xl object-cover"
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <VegIndicator isVeg={item.foodType !== "non_veg"} />
                          <p className="truncate font-display text-sm font-bold text-[#39251F]">
                            {item.name}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-[#7D1838]">
                          {formatPrice(item.price)}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[#6E5248]">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {unavailable ? (
                        <Badge variant="cream">Unavailable</Badge>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openCustomizationModal(item)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6E5248] hover:text-[#7D1838] cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" />
                            Customize
                          </button>
                          <button
                            type="button"
                            onClick={() => quickAddDish(item)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#7D1838] px-3 py-1 text-xs font-semibold text-[#FFF9F3] hover:bg-[#64152F] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Desktop Sticky Order Ticket */}
        <aside className="hidden lg:block">
          <div className="sticky top-20 rounded-3xl border border-[#362019]/12 bg-[#FFF9F3] p-5 shadow-card">
            {cartPanel}
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Cart Summary Pill */}
      {totals.itemCount > 0 && (
        <div className="fixed inset-x-4 bottom-20 z-40 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="flex w-full items-center justify-between rounded-full bg-[#7D1838] px-5 py-3 text-[#FFF9F3] shadow-burgundy cursor-pointer"
          >
            <span className="flex items-center gap-2 text-xs font-bold">
              <ShoppingBag className="h-4 w-4 text-[#F6D398]" />
              Table {selectedTableNumber} • {totals.itemCount} items
            </span>
            <span className="rounded-full bg-[#F6D398] px-3 py-1 text-xs font-bold text-[#39251F]">
              Review &amp; Send • {formatPrice(totals.totalAmount)}
            </span>
          </button>
        </div>
      )}

      {/* Mobile Cart Sheet */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-[95] flex items-end bg-[#39251F]/50 lg:hidden">
          <div className="max-h-[88vh] w-full overflow-y-auto rounded-t-3xl bg-[#FFF9F3] p-5 shadow-editorial">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileCartOpen(false)}
                className="rounded-full p-1.5 text-[#6E5248] hover:bg-[#FCEBDD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {cartPanel}
          </div>
        </div>
      )}

      {/* Item Customization Modal */}
      {customizingItem && (
        <div className="fixed inset-0 z-[96] flex items-center justify-center bg-[#39251F]/55 p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#362019]/15 bg-[#FFF9F3] p-6 shadow-editorial space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7D1838]">
                  Dish Customization
                </p>
                <h2 className="font-display text-xl font-bold text-[#39251F]">
                  {customizingItem.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCustomizingItem(null)}
                className="rounded-full p-1.5 text-[#6E5248] hover:bg-[#FCEBDD] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {customizingItem.sizes && customizingItem.sizes.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#39251F]">Size / Variant</p>
                <div className="flex flex-wrap gap-2">
                  {customizingItem.sizes.map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => setPickedSize(sz)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer",
                        pickedSize?.id === sz.id
                          ? "border-[#7D1838] bg-[#7D1838] text-[#FFF9F3]"
                          : "border-[#362019]/15 bg-white text-[#39251F]"
                      )}
                    >
                      {sz.label}
                      {sz.priceDelta > 0 ? ` (+${formatPrice(sz.priceDelta)})` : ""}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {customizingItem.addons && customizingItem.addons.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#39251F]">Add-ons</p>
                <div className="flex flex-wrap gap-2">
                  {customizingItem.addons.map((addon) => {
                    const active = pickedAddons.some((a) => a.id === addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() =>
                          setPickedAddons((prev) =>
                            active
                              ? prev.filter((a) => a.id !== addon.id)
                              : [...prev, addon]
                          )
                        }
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer",
                          active
                            ? "border-[#7D1838] bg-[#FCEBDD] text-[#7D1838]"
                            : "border-[#362019]/15 bg-white text-[#39251F]"
                        )}
                      >
                        {addon.label} (+{formatPrice(addon.price)})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#39251F]">Spice Level</p>
              <div className="flex flex-wrap gap-2">
                {["Mild", "Medium", "Spicy", "Extra Hot"].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setPickedSpice(sp)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer",
                      pickedSpice === sp
                        ? "border-[#7D1838] bg-[#7D1838] text-[#FFF9F3]"
                        : "border-[#362019]/15 bg-white text-[#39251F]"
                    )}
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#39251F]">
                Special Kitchen Instructions
              </label>
              <input
                type="text"
                value={pickedNotes}
                onChange={(e) => setPickedNotes(e.target.value)}
                placeholder="No garlic, extra hot, serve first..."
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs text-[#39251F] focus:border-[#7D1838] focus:outline-none"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="md"
                className="flex-1"
                onClick={() => setCustomizingItem(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                className="flex-1"
                onClick={handleSaveCustomLine}
              >
                {editingLineKey ? "Update Item" : "Add to Order"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function WaiterPosPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-[#6E5248]">Loading Waiter POS...</div>
      }
    >
      <WaiterPosInner />
    </Suspense>
  );
}
