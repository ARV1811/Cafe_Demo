"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Globe,
  Percent,
  Printer,
  QrCode,
  ReceiptText,
  Share2,
  Smartphone,
  Split,
  X,
} from "lucide-react";
import {
  ConsolidatedBill,
  DiningSession,
  PaymentAttempt,
  PaymentMethod,
} from "@/types";
import { diningSessionService, paymentService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";
import {
  printConsolidatedReceipt,
  shareReceiptAndText,
} from "@/lib/receiptGenerator";
import { Badge, Button, EmptyState } from "@/components/ui";
import { cn } from "@/lib/utils";

const CASHIER_METHODS: Array<{
  id: PaymentMethod;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "upi", label: "UPI", icon: Smartphone },
  { id: "card", label: "Card", icon: CreditCard },
  { id: "online", label: "Online Pay", icon: Globe },
  { id: "cash", label: "Cash", icon: Banknote },
];

export function CashierDashboard() {
  const pushToast = useUIStore((s) => s.pushToast);

  const [sessions, setSessions] = useState<DiningSession[]>([]);
  const [sessionBills, setSessionBills] = useState<
    Record<string, ConsolidatedBill>
  >({});
  const [payments, setPayments] = useState<PaymentAttempt[]>([]);

  const [activeBill, setActiveBill] = useState<ConsolidatedBill | null>(null);
  const [splitWays, setSplitWays] = useState<number>(1);
  const [discountAmount, setDiscountAmount] = useState<string>("0");
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("upi");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [processing, setProcessing] = useState(false);

  const loadBilling = useCallback(async () => {
    const res = await diningSessionService.getAllSessions();
    setSessions(res.data);

    const bills = await Promise.all(
      res.data.map(async (s) => {
        const b = await diningSessionService.getConsolidatedBill(s.id);
        return [s.id, b.data] as const;
      })
    );
    setSessionBills(Object.fromEntries(bills));
    setPayments(cafeRepository.getSnapshot().payments);
  }, []);

  useEffect(() => {
    loadBilling();
    return cafeRepository.subscribe(loadBilling);
  }, [loadBilling]);

  const billsRequested = sessions.filter((s) => s.status === "bill_requested");
  const unpaidTables = sessions.filter(
    (s) =>
      s.status === "active" &&
      (sessionBills[s.id]?.orderCount ?? s.orderIds.length) > 0
  );
  const completedSessions = sessions.filter(
    (s) => s.status === "paid" || s.status === "closed"
  );

  const pendingPayableSum = [...billsRequested, ...unpaidTables].reduce(
    (sum, s) => sum + (sessionBills[s.id]?.totalPayable ?? 0),
    0
  );
  const collectedTodaySum = completedSessions.reduce(
    (sum, s) => sum + (sessionBills[s.id]?.totalPayable ?? 0),
    0
  );

  const openBillModal = async (session: DiningSession) => {
    setDiscountAmount("0");
    setSplitWays(1);
    const res = await diningSessionService.getConsolidatedBill(session.id, 0);
    setActiveBill(res.data);
    setGuestName(session.guestName || `Table ${session.tableNumber} Guest`);
    setGuestPhone(session.guestPhone || "");
    setSelectedMethod(session.paymentMethod || "upi");
  };

  const applyAuthorizedDiscount = async () => {
    if (!activeBill) return;
    const numeric = Math.max(0, Number(discountAmount) || 0);
    const res = await diningSessionService.getConsolidatedBill(
      activeBill.session.id,
      numeric
    );
    setActiveBill(res.data);
    pushToast({
      title: `Discount ${formatPrice(numeric)} applied`,
      tone: "success",
    });
  };

  const handleAcceptPayment = async () => {
    if (!activeBill || processing) return;
    setProcessing(true);
    try {
      const init = await paymentService.initiatePayment(
        activeBill.session.id,
        activeBill.totalPayable,
        {
          method: selectedMethod,
          customerName: guestName.trim() || `Table ${activeBill.session.tableNumber} Guest`,
          customerPhone: guestPhone.trim() || "Walk-in",
        }
      );
      const verified = await paymentService.getPaymentStatus(init.data.id);
      if (verified.data.status === "verified") {
        await diningSessionService.closeSession(activeBill.session.id, {
          releaseTable: true,
          managerOverride: true,
        });
        pushToast({
          title: `Payment Accepted — Table ${activeBill.session.tableNumber}`,
          description: `${formatPrice(activeBill.totalPayable)} via ${selectedMethod.toUpperCase()} • Session closed.`,
          tone: "success",
        });
        setActiveBill(null);
        await loadBilling();
      }
    } finally {
      setProcessing(false);
    }
  };

  const perSplitAmount =
    activeBill && splitWays > 1
      ? Number((activeBill.totalPayable / splitWays).toFixed(2))
      : activeBill?.totalPayable ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7C1835]">
          Cashier &amp; Settlement Counter
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#362019]">
          Cashier{" "}
          <span className="font-script font-normal text-[#7C1835]">
            Billing Desk
          </span>
        </h1>
        <p className="mt-1 text-sm text-[#6E5248]">
          Settle requested table bills, split checks, apply authorized discounts, and print or share receipts.
        </p>
      </div>

      {/* Cashier KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-[#7C1835]/20 bg-[#7C1835] p-5 text-[#FFFBF7] shadow-burgundy">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#F6D398]">
            Bills Requested
          </span>
          <p className="mt-2 font-display text-3xl font-bold">
            {billsRequested.length}
          </p>
          <p className="mt-1 text-xs text-[#FFF0E5]/85">
            Ready for immediate checkout
          </p>
        </div>

        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6E5248]">
            Unpaid Active Tables
          </span>
          <p className="mt-2 font-display text-3xl font-bold text-[#362019]">
            {unpaidTables.length}
          </p>
          <p className="mt-1 text-xs text-[#6E5248]">
            Running dine-in table tabs
          </p>
        </div>

        <div className="rounded-3xl border border-[#362019]/10 bg-[#F6D398]/45 p-5 shadow-card">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#362019]">
            Payment Pending Total
          </span>
          <p className="mt-2 font-display text-3xl font-bold text-[#7C1835]">
            {formatPrice(pendingPayableSum)}
          </p>
          <p className="mt-1 text-xs text-[#6E5248]">
            Across open + requested sessions
          </p>
        </div>

        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6E5248]">
            Completed Payments
          </span>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-800">
            {formatPrice(collectedTodaySum)}
          </p>
          <p className="mt-1 text-xs text-[#6E5248]">
            {completedSessions.length} settled sessions
          </p>
        </div>
      </div>

      {/* Bills Requested + Unpaid Tables */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card lg:col-span-7 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#362019] flex items-center gap-2">
            <ReceiptText className="h-5 w-5 text-[#7C1835]" />
            Bills Requested &amp; Open Table Tabs
          </h2>

          {billsRequested.length + unpaidTables.length === 0 ? (
            <EmptyState
              icon={<QrCode className="h-6 w-6" />}
              title="All table bills are settled"
              description="New open tabs or bill requests will appear here automatically."
            />
          ) : (
            <div className="space-y-3">
              {[...billsRequested, ...unpaidTables].map((session) => {
                const bill = sessionBills[session.id];
                const isRequested = session.status === "bill_requested";
                return (
                  <div
                    key={session.id}
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4",
                      isRequested
                        ? "border-[#7C1835]/30 bg-[#FFF0E5]/85"
                        : "border-[#362019]/10 bg-white"
                    )}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-xl font-bold text-[#362019]">
                          Table {session.tableNumber}
                        </span>
                        <span className="rounded-full bg-[#FFF0E5] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#7C1835]">
                          #{session.sessionCode}
                        </span>
                        <Badge variant={isRequested ? "burgundy" : "golden"}>
                          {isRequested ? "Bill Requested" : "Open Tab"}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#6E5248]">
                        {bill?.orderCount ?? session.orderIds.length} orders •{" "}
                        {bill?.totalItemsCount ?? 0} items • Updated{" "}
                        {formatTimeAgoOrClock(session.updatedAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-[11px] text-[#6E5248]">Payable</p>
                        <p className="font-display text-xl font-bold text-[#7C1835]">
                          {bill ? formatPrice(bill.totalPayable) : "—"}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant={isRequested ? "primary" : "outline"}
                        size="sm"
                        onClick={() => openBillModal(session)}
                      >
                        Open Bill
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Completed Payments */}
        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card lg:col-span-5 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#362019] flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            Completed Settlements ({completedSessions.length})
          </h2>

          {completedSessions.length === 0 ? (
            <p className="rounded-2xl bg-[#FFF0E5]/55 px-4 py-4 text-xs text-[#6E5248]">
              Settled sessions and verification references will appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {completedSessions.map((session) => {
                const bill = sessionBills[session.id];
                const payment = payments.find(
                  (p) => p.sessionId === session.id && p.status === "verified"
                );
                return (
                  <div
                    key={session.id}
                    className="rounded-2xl border border-[#362019]/10 bg-white p-3.5 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#362019]">
                        Table {session.tableNumber} • #{session.sessionCode}
                      </span>
                      <span className="font-bold text-emerald-800">
                        {bill ? formatPrice(bill.totalPayable) : "Paid"}
                      </span>
                    </div>
                    <p className="text-[#6E5248]">
                      {(payment?.method || session.paymentMethod || "paid").toUpperCase()}{" "}
                      {payment?.referenceCode ? `• Ref ${payment.referenceCode}` : ""}
                    </p>
                    {bill && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            printConsolidatedReceipt(
                              bill,
                              payment,
                              session.guestName,
                              session.guestPhone
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-[#362019]/15 px-3 py-1 font-semibold text-[#362019] hover:border-[#7C1835] cursor-pointer"
                        >
                          <Printer className="h-3 w-3" />
                          Print
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            shareReceiptAndText(
                              bill,
                              payment,
                              session.guestName,
                              session.guestPhone
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <Share2 className="h-3 w-3" />
                          Share Receipt
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cashier Settlement & Split Bill Modal */}
      {activeBill && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#362019]/55 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#362019]/15 bg-[#FFFBF7] p-6 shadow-editorial space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#362019]/10 pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#7C1835]">
                  Cashier Settlement Terminal
                </p>
                <h3 className="font-display text-2xl font-bold text-[#362019]">
                  Table {activeBill.session.tableNumber} • Session #
                  {activeBill.session.sessionCode}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveBill(null)}
                aria-label="Close settlement modal"
                className="rounded-full p-2 text-[#362019] hover:bg-[#FFF0E5] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Consolidated Orders */}
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {activeBill.orders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-[#362019]/10 bg-white p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-bold text-[#362019]">
                    <span>Order #{ord.orderNumber}</span>
                    <span>{ord.status.replace("_", " ")}</span>
                  </div>
                  {ord.items.map((it, idx) => (
                    <div
                      key={`${ord.id}-${idx}`}
                      className="flex justify-between text-[#6E5248]"
                    >
                      <span>
                        {it.quantity}× {it.name}
                      </span>
                      <span className="font-semibold text-[#362019]">
                        {formatPrice(it.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* Authorized Discount & Split Check */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#362019]/10 bg-white p-3.5 space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#362019]">
                  <Percent className="h-3.5 w-3.5 text-[#7C1835]" />
                  Apply Authorized Discount (₹)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="0"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(e.target.value)}
                    className="w-full rounded-xl border border-[#362019]/15 px-3 py-1.5 text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={applyAuthorizedDiscount}
                  >
                    Apply
                  </Button>
                </div>
              </div>

              <div className="rounded-2xl border border-[#362019]/10 bg-white p-3.5 space-y-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#362019]">
                  <Split className="h-3.5 w-3.5 text-[#7C1835]" />
                  Split Bill Between Guests
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4].map((ways) => (
                    <button
                      key={ways}
                      type="button"
                      onClick={() => setSplitWays(ways)}
                      className={cn(
                        "flex-1 rounded-xl py-1.5 text-xs font-bold cursor-pointer",
                        splitWays === ways
                          ? "bg-[#7C1835] text-white"
                          : "bg-[#FFF0E5] text-[#362019]"
                      )}
                    >
                      {ways === 1 ? "Full" : `${ways}×`}
                    </button>
                  ))}
                </div>
                {splitWays > 1 && (
                  <p className="text-[11px] font-semibold text-[#7C1835]">
                    {formatPrice(perSplitAmount)} per guest ({splitWays} ways)
                  </p>
                )}
              </div>
            </div>

            {/* Guest Info for Receipt */}
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Guest Name"
                className="rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs"
              />
              <input
                type="tel"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="WhatsApp Number (for receipt share)"
                className="rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs"
              />
            </div>

            {/* Payment Method */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CASHIER_METHODS.map((m) => {
                const Icon = m.icon;
                const active = selectedMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMethod(m.id)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-bold cursor-pointer",
                      active
                        ? "border-[#7C1835] bg-[#FFF0E5] text-[#7C1835]"
                        : "border-[#362019]/12 bg-white text-[#362019]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {/* Summary & Settlement Actions */}
            <div className="rounded-2xl bg-[#FFF0E5]/80 p-4 text-xs space-y-1">
              <div className="flex justify-between text-[#6E5248]">
                <span>Subtotal</span>
                <span>{formatPrice(activeBill.subtotal)}</span>
              </div>
              {activeBill.discountAmount > 0 && (
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>Discounts</span>
                  <span>-{formatPrice(activeBill.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6E5248]">
                <span>Cafe GST (5%)</span>
                <span>{formatPrice(activeBill.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-[#362019]/10 pt-2 text-base font-bold text-[#7C1835]">
                <span>Final Payable</span>
                <span>{formatPrice(activeBill.totalPayable)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    printConsolidatedReceipt(
                      activeBill,
                      null,
                      guestName,
                      guestPhone
                    )
                  }
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Receipt
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    shareReceiptAndText(
                      activeBill,
                      null,
                      guestName,
                      guestPhone
                    )
                  }
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share Receipt
                </Button>
              </div>

              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={processing}
                onClick={handleAcceptPayment}
              >
                <CheckCircle2 className="h-4 w-4" />
                {processing
                  ? "Settling..."
                  : `Accept Payment ${formatPrice(activeBill.totalPayable)}`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
