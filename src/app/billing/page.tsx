"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Download,
  Globe,
  Loader2,
  MessageCircle,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  Share2,
  ShieldCheck,
  Smartphone,
  Tag,
} from "lucide-react";
import {
  ConsolidatedBill,
  PaymentAttempt,
  PaymentMethod,
} from "@/types";
import {
  couponService,
  diningSessionService,
  paymentService,
} from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useTableStore, useUIStore } from "@/store";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";
import { buildConsolidatedWhatsAppBillUrl } from "@/lib/whatsapp";
import {
  downloadConsolidatedReceiptPng,
  generateConsolidatedReceiptBlob,
  printConsolidatedReceipt,
  shareReceiptAndText,
} from "@/lib/receiptGenerator";
import { Badge, Button, EmptyState, ErrorState } from "@/components/ui";
import { cn } from "@/lib/utils";

const BILLING_PAYMENT_METHODS: Array<{
  id: PaymentMethod;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "upi", label: "UPI", desc: "GPay / PhonePe / Paytm", icon: Smartphone },
  { id: "card", label: "Card", desc: "Credit / Debit Card", icon: CreditCard },
  { id: "online", label: "Online Pay", desc: "NetBanking / Wallet", icon: Globe },
  { id: "cash", label: "Cash at Counter", desc: "Settle at cashier desk", icon: Banknote },
];

function ConsolidatedBillingContent() {
  const searchParams = useSearchParams();
  const querySessionId = searchParams.get("session");
  const queryTable = searchParams.get("table");

  const activeSession = useTableStore((s) => s.activeSession);
  const tableNumber = useTableStore((s) => s.tableNumber);
  const setActiveSession = useTableStore((s) => s.setActiveSession);
  const setLastPlacedOrder = useTableStore((s) => s.setLastPlacedOrder);
  const pushToast = useUIStore((s) => s.pushToast);

  const resolvedSessionId = querySessionId || activeSession?.id || "";
  const fallbackTable = queryTable || tableNumber || "";

  const [bill, setBill] = useState<ConsolidatedBill | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Guest & Promo & Service Charge
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const [extraDiscount, setExtraDiscount] = useState(0);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [serviceChargeRate, setServiceChargeRate] = useState<0 | 0.05>(0);

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [paying, setPaying] = useState(false);
  const [paymentAttempt, setPaymentAttempt] = useState<PaymentAttempt | null>(
    null
  );
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(
    null
  );
  const [sharingReceipt, setSharingReceipt] = useState(false);

  const loadBill = useCallback(async () => {
    let targetSessionId = resolvedSessionId;
    if (!targetSessionId && fallbackTable) {
      const activeRes = await diningSessionService.getActiveSession(fallbackTable);
      if (activeRes.data) {
        targetSessionId = activeRes.data.id;
        setActiveSession(activeRes.data);
      }
    }

    if (!targetSessionId) {
      setLoading(false);
      return;
    }
    try {
      const res = await diningSessionService.getConsolidatedBill(
        targetSessionId,
        extraDiscount,
        serviceChargeRate
      );
      setBill(res.data);
      if (res.data.session.guestName) {
        setGuestName((prev) => prev || res.data.session.guestName || "");
      }
      if (res.data.session.guestPhone) {
        setGuestPhone((prev) => prev || res.data.session.guestPhone || "");
      }
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load session bill."
      );
    } finally {
      setLoading(false);
    }
  }, [
    resolvedSessionId,
    fallbackTable,
    extraDiscount,
    serviceChargeRate,
    setActiveSession,
  ]);

  useEffect(() => {
    loadBill();
    return cafeRepository.subscribe(loadBill);
  }, [loadBill]);

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bill || !promoCode.trim()) return;
    const res = await couponService.validateCoupon(
      promoCode.trim(),
      bill.subtotal
    );
    if (res.data.valid) {
      setExtraDiscount(res.data.discountAmount);
      setPromoMessage(res.data.message);
    } else {
      setExtraDiscount(0);
      setPromoMessage(res.data.message);
    }
  };

  const handleConfirmAndPay = async () => {
    if (!bill || paying) return;

    // Require Name & WhatsApp number before payment
    if (!guestName.trim() || guestName.trim().length < 2) {
      setFormError("Please enter your full name before confirming payment.");
      return;
    }
    if (!/^[+\d\s()-]{7,20}$/.test(guestPhone.trim())) {
      setFormError(
        "Please enter a valid mobile / WhatsApp number to receive your final bill."
      );
      return;
    }
    setFormError(null);
    setPaymentError(null);
    setPaying(true);

    try {
      const initRes = await paymentService.initiatePayment(
        bill.session.id,
        bill.totalPayable,
        {
          method: paymentMethod,
          customerName: guestName.trim(),
          customerPhone: guestPhone.trim(),
          simulateFailure,
        }
      );

      if (!initRes.success || initRes.data.status === "failed") {
        setPaymentAttempt(initRes.data);
        setPaymentError(
          initRes.data.failureReason ||
            "Payment failed or was cancelled. Your dining session remains active."
        );
        pushToast({
          title: "Payment Failed — Session Preserved",
          description: "All your orders are safe. You can retry payment anytime.",
          tone: "warning",
        });
        return;
      }

      // Verify payment status cleanly before closing session
      const verifyRes = await paymentService.getPaymentStatus(initRes.data.id);
      if (verifyRes.data.status === "verified") {
        setPaymentAttempt(verifyRes.data);
        const closedRes = await diningSessionService.closeSession(
          bill.session.id,
          { releaseTable: false }
        );
        setActiveSession(closedRes.data);
        setLastPlacedOrder(null);

        const receiptUrl =
          typeof window !== "undefined"
            ? `${window.location.origin}/billing?session=${encodeURIComponent(
                bill.session.id
              )}`
            : undefined;

        const waUrl = buildConsolidatedWhatsAppBillUrl(
          bill,
          verifyRes.data,
          guestPhone.trim(),
          guestName.trim(),
          receiptUrl
        );
        if (typeof window !== "undefined") {
          window.open(waUrl, "_blank", "noopener,noreferrer");
          downloadConsolidatedReceiptPng(
            bill,
            verifyRes.data,
            guestName.trim(),
            guestPhone.trim()
          ).catch(() => {
            // Ignore automatic download failure; manual download button remains visible
          });
        }

        pushToast({
          title: "Payment Verified & Receipt Ready",
          description: `Official receipt & WhatsApp bill ready for ${guestPhone.trim()}.`,
          tone: "success",
        });

        await loadBill();
      }
    } catch (err) {
      setPaymentError(
        err instanceof Error ? err.message : "Payment could not be completed."
      );
    } finally {
      setPaying(false);
    }
  };

  const continueOrderingHref =
    bill?.session.tableNumber || tableNumber
      ? `/menu?table=${encodeURIComponent(
          bill?.session.tableNumber || tableNumber!
        )}`
      : "/menu";

  const isPaidOrClosed =
    bill?.session.status === "paid" ||
    bill?.session.status === "closed" ||
    paymentAttempt?.status === "verified";

  useEffect(() => {
    if (!bill || !isPaidOrClosed) {
      setReceiptPreviewUrl(null);
      return;
    }
    let active = true;
    let objectUrl: string | null = null;

    generateConsolidatedReceiptBlob(bill, paymentAttempt, guestName, guestPhone)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setReceiptPreviewUrl(objectUrl);
      })
      .catch(() => {
        if (active) setReceiptPreviewUrl(null);
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [bill, isPaidOrClosed, paymentAttempt, guestName, guestPhone]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-32 pb-24 text-center text-sm text-[#6E5248]">
        Loading your consolidated table bill...
      </div>
    );
  }

  if (error || !bill) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-32 pb-24 space-y-4">
        {error ? (
          <ErrorState message={error} onRetry={loadBill} />
        ) : (
          <EmptyState
            icon={<Receipt className="h-6 w-6" />}
            title="No active dining session found"
            description="Scan your table QR code or select a table on the menu to begin continuous dine-in ordering."
            actionLabel="Go to Menu"
            onAction={() => {
              window.location.href = "/menu";
            }}
          />
        )}
      </div>
    );
  }

  const receiptLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/billing?session=${encodeURIComponent(
          bill.session.id
        )}`
      : undefined;

  const whatsappUrl = buildConsolidatedWhatsAppBillUrl(
    bill,
    paymentAttempt,
    guestPhone,
    guestName,
    receiptLink
  );

  const handleShareReceiptAndText = async () => {
    setSharingReceipt(true);
    try {
      const mode = await shareReceiptAndText(
        bill,
        paymentAttempt,
        guestName,
        guestPhone
      );
      pushToast({
        title:
          mode === "native_shared"
            ? "Shared Receipt + Bill Text"
            : "Receipt Downloaded & WhatsApp Opened",
        description:
          mode === "native_shared"
            ? "Both the receipt image and bill text were sent."
            : "Receipt PNG downloaded (and copied if allowed) + WhatsApp text opened.",
        tone: "success",
      });
    } catch {
      // User cancelled share sheet or browser blocked popup
    } finally {
      setSharingReceipt(false);
    }
  };

  const handleDownloadPng = async () => {
    try {
      await downloadConsolidatedReceiptPng(
        bill,
        paymentAttempt,
        guestName,
        guestPhone
      );
      pushToast({
        title: "Receipt Image Downloaded",
        description: `Saved brew-bite-receipt-${bill.session.sessionCode}.png`,
        tone: "success",
      });
    } catch {
      pushToast({
        title: "Could not download receipt",
        tone: "warning",
      });
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#FFF0E5]/55 pt-28 pb-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Guard: Easy Return if Clicked Accidentally */}
        {!isPaidOrClosed && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={continueOrderingHref}
              className="inline-flex items-center gap-2 rounded-full border border-[#7C1835]/25 bg-[#FFFBF7] px-4 py-2 text-xs font-bold text-[#7C1835] hover:bg-[#7C1835] hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Continue Ordering (Keep Session Open)
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#362019]">
              <QrCode className="h-3.5 w-3.5 text-[#7C1835]" />
              Table {bill.session.tableNumber} • Session #{bill.session.sessionCode}
            </span>
          </div>
        )}

        {/* Paid Final Receipt Hero */}
        {isPaidOrClosed ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="rounded-3xl border border-emerald-700/20 bg-[#7C1835] p-6 text-[#FFFBF7] shadow-editorial sm:p-9"
          >
            <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
              <div className="space-y-4 lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-[#F6D398]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Payment Verified &amp; Official Receipt Ready</span>
                </div>

                <div>
                  <h1 className="font-display text-3xl font-bold sm:text-4xl">
                    Thank you for dining with us
                    {guestName ? `, ${guestName}` : ""}!
                  </h1>
                  <p className="mt-1 text-sm text-[#FFF0E5]/85">
                    Table {bill.session.tableNumber} • Session #
                    {bill.session.sessionCode}
                    {paymentAttempt?.referenceCode
                      ? ` • Ref ${paymentAttempt.referenceCode}`
                      : ""}
                  </p>
                  <p className="mt-2 font-display text-2xl font-bold text-[#F6D398]">
                    Total Settled: {formatPrice(bill.totalPayable)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={sharingReceipt}
                    onClick={handleShareReceiptAndText}
                    className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
                  >
                    <Share2 className="h-4 w-4" />
                    {sharingReceipt
                      ? "Preparing Receipt..."
                      : "Share Receipt + Text (WhatsApp)"}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    className="inline-flex items-center gap-2 rounded-full bg-[#FFFBF7] px-4 py-2.5 text-xs font-bold text-[#7C1835] hover:bg-[#FFF0E5] cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    Download Receipt (PNG)
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      printConsolidatedReceipt(
                        bill,
                        paymentAttempt,
                        guestName,
                        guestPhone
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-[#FFFBF7] hover:bg-white/20 cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    Print / Save PDF
                  </button>

                  {guestPhone && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-[#FFFBF7] hover:bg-white/20"
                    >
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp Text Only
                    </a>
                  )}

                  <Link href={continueOrderingHref}>
                    <Button variant="secondary" size="md">
                      Start New Table Session
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Official Visual Receipt Preview */}
              <div className="lg:col-span-5 flex justify-center">
                {receiptPreviewUrl ? (
                  <div className="overflow-hidden rounded-2xl border border-white/20 bg-[#FFFBF7] p-2 shadow-editorial max-w-[270px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={receiptPreviewUrl}
                      alt={`Official receipt for session #${bill.session.sessionCode}`}
                      className="w-full rounded-xl"
                    />
                  </div>
                ) : (
                  <div className="flex h-56 w-56 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-xs text-[#FFF0E5]">
                    Rendering receipt...
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C1835]">
              Final Consolidated Table Bill
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-[#362019] sm:text-4xl">
              Complete Dining &amp;{" "}
              <span className="font-script font-normal text-[#7C1835]">
                Pay Bill
              </span>
            </h1>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Itemized Session Orders */}
          <div className="space-y-4 lg:col-span-7">
            {bill.orders.length === 0 ? (
              <EmptyState
                title="No orders in this session yet"
                description="Return to the menu to add dishes before paying."
                actionLabel="Back to Menu"
                onAction={() => {
                  window.location.href = continueOrderingHref;
                }}
              />
            ) : (
              bill.orders.map((order, idx) => (
                <div
                  key={order.id}
                  className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#362019]/10 pb-3">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E5248]">
                        Order {idx + 1} of {bill.orderCount}
                      </span>
                      <h3 className="font-display text-lg font-bold text-[#362019]">
                        #{order.orderNumber}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#6E5248]">
                        {formatTimeAgoOrClock(order.createdAt)}
                      </span>
                      <Badge variant="cream">
                        {order.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {order.items.map((item, itemIdx) => (
                      <div
                        key={`${item.menuItemId}-${itemIdx}`}
                        className="flex items-start justify-between gap-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-[#362019]">
                            {item.quantity}× {item.name}
                          </p>
                          {(item.customization?.selectedSize ||
                            item.customization?.selectedAddons?.length > 0) && (
                            <p className="text-xs text-[#6E5248]">
                              {item.customization?.selectedSize?.label}
                              {item.customization?.selectedSize &&
                              item.customization?.selectedAddons?.length > 0
                                ? " • "
                                : ""}
                              {item.customization?.selectedAddons
                                ?.map((a) => a.label)
                                .join(", ")}
                            </p>
                          )}
                        </div>
                        <span className="font-semibold text-[#362019]">
                          {formatPrice(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Right: Consolidated Totals + Guest Info + Payment */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-editorial space-y-5">
              <div className="flex items-center justify-between border-b border-[#362019]/10 pb-3">
                <h2 className="font-display text-xl font-bold text-[#362019]">
                  Bill Summary
                </h2>
                <span className="text-xs font-semibold text-[#7C1835]">
                  {bill.orderCount} Orders • {bill.totalItemsCount} Items
                </span>
              </div>

              {/* Promo Code */}
              {!isPaidOrClosed && (
                <form onSubmit={handleApplyPromo} className="space-y-1.5">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7C1835]" />
                      <input
                        type="text"
                        value={promoCode}
                        onChange={(e) =>
                          setPromoCode(e.target.value.toUpperCase())
                        }
                        placeholder="Promo code (e.g. WELCOME15)"
                        className="w-full rounded-full border border-[#362019]/15 bg-[#FFF0E5]/55 py-2 pl-9 pr-3 text-xs"
                      />
                    </div>
                    <Button type="submit" variant="outline" size="sm">
                      Apply
                    </Button>
                  </div>
                  {promoMessage && (
                    <p className="text-[11px] text-[#7C1835]">{promoMessage}</p>
                  )}
                </form>
              )}

              {/* Optional Service Charge */}
              {!isPaidOrClosed && (
                <div className="flex items-center justify-between rounded-2xl bg-[#FFF0E5]/70 px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-[#362019]">
                    Hospitality Service Charge
                  </span>
                  <div className="flex gap-1.5">
                    {([0, 0.05] as const).map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setServiceChargeRate(rate)}
                        className={cn(
                          "rounded-full px-3 py-1 font-semibold cursor-pointer",
                          serviceChargeRate === rate
                            ? "bg-[#7C1835] text-white"
                            : "bg-white text-[#362019]"
                        )}
                      >
                        {rate === 0 ? "None" : "5%"}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Line Totals */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[#6E5248]">
                  <span>Consolidated Subtotal</span>
                  <span className="font-medium text-[#362019]">
                    {formatPrice(bill.subtotal)}
                  </span>
                </div>
                {bill.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-800">
                    <span>Discounts</span>
                    <span className="font-semibold">
                      -{formatPrice(bill.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[#6E5248]">
                  <span>Cafe GST (5%)</span>
                  <span className="font-medium text-[#362019]">
                    {formatPrice(bill.taxAmount)}
                  </span>
                </div>
                {bill.serviceCharge > 0 && (
                  <div className="flex justify-between text-[#6E5248]">
                    <span>Service Charge (5%)</span>
                    <span className="font-medium text-[#362019]">
                      {formatPrice(bill.serviceCharge)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-[#362019]/12 pt-3">
                  <span className="font-display text-lg font-bold text-[#362019]">
                    Final Payable
                  </span>
                  <span className="font-display text-2xl font-bold text-[#7C1835]">
                    {formatPrice(bill.totalPayable)}
                  </span>
                </div>
              </div>

              {!isPaidOrClosed && bill.orders.length > 0 && (
                <>
                  {/* Guest Name & WhatsApp Number */}
                  <div className="space-y-3 border-t border-[#362019]/10 pt-4">
                    <p className="text-xs font-bold text-[#362019]">
                      Your Details for Final WhatsApp Bill *
                    </p>
                    <input
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Full Name *"
                      className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2.5 text-sm"
                    />
                    <input
                      type="tel"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      placeholder="WhatsApp Mobile Number (e.g. +91 98765 43210) *"
                      className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2.5 text-sm"
                    />
                    {formError && (
                      <p className="text-xs text-[#7C1835]">{formError}</p>
                    )}
                  </div>

                  {/* Payment Options */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold text-[#362019]">
                      Choose Payment Method
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {BILLING_PAYMENT_METHODS.map((opt) => {
                        const Icon = opt.icon;
                        const active = paymentMethod === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPaymentMethod(opt.id)}
                            className={cn(
                              "flex flex-col items-start rounded-2xl border p-3 text-left transition-all cursor-pointer",
                              active
                                ? "border-[#7C1835] bg-[#FFF0E5]"
                                : "border-[#362019]/12 bg-white hover:border-[#7C1835]/35"
                            )}
                          >
                            <Icon
                              className={cn(
                                "h-4 w-4",
                                active ? "text-[#7C1835]" : "text-[#6E5248]"
                              )}
                            />
                            <span className="mt-1.5 text-xs font-bold text-[#362019]">
                              {opt.label}
                            </span>
                            <span className="text-[10px] text-[#6E5248]">
                              {opt.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Demo Failure Simulator */}
                  <label className="flex items-center gap-2 rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/55 px-3 py-2 text-[11px] text-[#6E5248] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simulateFailure}
                      onChange={(e) => setSimulateFailure(e.target.checked)}
                      className="accent-[#7C1835]"
                    />
                    Simulate Payment Failure (tests session preservation &amp; retry)
                  </label>

                  {paymentError && (
                    <div className="rounded-2xl border border-[#7C1835]/30 bg-[#7C1835]/8 p-3.5 text-xs text-[#7C1835] space-y-2">
                      <p className="flex items-center gap-1.5 font-bold">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        Payment Not Completed
                      </p>
                      <p>{paymentError}</p>
                    </div>
                  )}

                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    disabled={paying}
                    onClick={handleConfirmAndPay}
                    className="w-full py-4 text-base"
                  >
                    {paying ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verifying Payment...
                      </>
                    ) : paymentError ? (
                      <>
                        <RefreshCw className="h-4 w-4" />
                        Retry Payment • {formatPrice(bill.totalPayable)}
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        Confirm &amp; Pay {formatPrice(bill.totalPayable)}
                      </>
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ConsolidatedBillingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 pt-32 pb-24 text-center text-sm text-[#6E5248]">
          Preparing consolidated bill...
        </div>
      }
    >
      <ConsolidatedBillingContent />
    </Suspense>
  );
}
