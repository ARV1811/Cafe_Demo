"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CreditCard,
  Plus,
  Printer,
  ReceiptText,
  RotateCcw,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  ConsolidatedBill,
  DiningSession,
  ExpenseCategory,
  ExpenseRecord,
  Order,
  PaymentMethod,
  RefundRecord,
} from "@/types";
import {
  diningSessionService,
  expenseService,
  financeService,
  orderService,
} from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";
import { printConsolidatedReceipt } from "@/lib/receiptGenerator";
import { Badge, Button } from "@/components/ui";
import { cn } from "@/lib/utils";

type FinanceTab = "payments" | "expenses" | "invoices";

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Ingredients & Stock",
  "Supplier Payments",
  "Staff Salaries",
  "Rent & Utilities",
  "Marketing",
  "Maintenance & Misc",
];

function FinanceContent() {
  const searchParams = useSearchParams();
  const queryTab = searchParams.get("tab") as FinanceTab | null;
  const pushToast = useUIStore((s) => s.pushToast);

  const [tab, setTab] = useState<FinanceTab>(queryTab || "payments");
  const [orders, setOrders] = useState<Order[]>([]);
  const [sessions, setSessions] = useState<DiningSession[]>([]);
  const [sessionBills, setSessionBills] = useState<
    Record<string, ConsolidatedBill>
  >({});
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);

  // Partial payment state
  const [partialOrderId, setPartialOrderId] = useState("");
  const [partialAmount, setPartialAmount] = useState("200");
  const [partialMethod, setPartialMethod] = useState<PaymentMethod>("upi");

  // Refund form
  const [refundRef, setRefundRef] = useState("");
  const [refundCustomer, setRefundCustomer] = useState("");
  const [refundAmount, setRefundAmount] = useState("250");
  const [refundReason, setRefundReason] = useState("Item quality / adjustment");
  const [refundMethod, setRefundMethod] = useState<PaymentMethod>("upi");

  // Expense form
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] =
    useState<ExpenseCategory>("Ingredients & Stock");
  const [expAmount, setExpAmount] = useState("1500");
  const [expPaidTo, setExpPaidTo] = useState("");
  const [expMode, setExpMode] =
    useState<ExpenseRecord["paymentMode"]>("bank_transfer");

  useEffect(() => {
    if (queryTab && ["payments", "expenses", "invoices"].includes(queryTab)) {
      setTab(queryTab);
    }
  }, [queryTab]);

  const loadData = useCallback(async () => {
    const [oRes, sRes, eRes, rRes] = await Promise.all([
      orderService.getOrders(),
      diningSessionService.getAllSessions(),
      expenseService.getExpenses(),
      financeService.getRefunds(),
    ]);
    setOrders(oRes.data);
    setSessions(sRes.data);
    setExpenses(eRes.data);
    setRefunds(rRes.data);
    setPartialOrderId((prev) => prev || oRes.data[0]?.id || "");

    const bills = await Promise.all(
      sRes.data.map(async (s) => {
        const b = await diningSessionService.getConsolidatedBill(s.id);
        return [s.id, b.data] as const;
      })
    );
    setSessionBills(Object.fromEntries(bills));
  }, []);

  useEffect(() => {
    loadData();
    return cafeRepository.subscribe(loadData);
  }, [loadData]);

  const totalOrderRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const grossRevenue = 24800 + totalOrderRevenue;
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const estimatedProfit = grossRevenue - totalExpenses;

  const handleRecordPartial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partialOrderId) return;
    await financeService.recordPartialOrderPayment(
      partialOrderId,
      partialMethod,
      Math.max(1, Number(partialAmount) || 0)
    );
    pushToast({ title: "Partial payment recorded", tone: "success" });
    await loadData();
  };

  const handleIssueRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundRef.trim() || !refundCustomer.trim()) return;
    await financeService.issueRefund({
      orderOrSessionRef: refundRef.trim(),
      customerName: refundCustomer.trim(),
      amount: Number(refundAmount) || 0,
      reason: refundReason.trim(),
      method: refundMethod,
    });
    setRefundRef("");
    setRefundCustomer("");
    pushToast({ title: "Refund processed", tone: "success" });
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || !expPaidTo.trim()) return;
    await expenseService.addExpense({
      title: expTitle.trim(),
      category: expCategory,
      amount: Math.max(1, Number(expAmount) || 0),
      date: new Date().toISOString().slice(0, 10),
      paidTo: expPaidTo.trim(),
      paymentMode: expMode,
    });
    setExpTitle("");
    setExpPaidTo("");
    pushToast({ title: "Expense recorded", tone: "success" });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#362019]">
          Finance &amp;{" "}
          <span className="font-script font-normal text-[#7C1835]">
            Accounting
          </span>
        </h1>
        <p className="mt-1 text-sm text-[#6E5248]">
          Track payments, partial splits, refunds, operating expenses, P&amp;L, and GST invoices.
        </p>
      </div>

      {/* Finance Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-[#7C1835]/20 bg-[#7C1835] p-5 text-[#FFFBF7] shadow-burgundy">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#F6D398]">
            Revenue Snapshot
          </span>
          <p className="mt-2 font-display text-3xl font-bold">
            {formatPrice(grossRevenue)}
          </p>
        </div>
        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6E5248]">
            Total Expenses
          </span>
          <p className="mt-2 font-display text-3xl font-bold text-[#7C1835]">
            {formatPrice(totalExpenses)}
          </p>
        </div>
        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6E5248]">
            Estimated Net Profit
          </span>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-800">
            {formatPrice(estimatedProfit)}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "payments" as const, label: "Payments & Refunds", icon: CreditCard },
          { id: "expenses" as const, label: "Expenses & P&L", icon: Wallet },
          { id: "invoices" as const, label: "GST Invoices", icon: ReceiptText },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer",
                tab === item.id
                  ? "bg-[#7C1835] text-white shadow-burgundy"
                  : "border border-[#362019]/12 bg-[#FFFBF7] text-[#362019]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Payments & Refunds Tab */}
      {tab === "payments" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card space-y-3">
              <h2 className="font-display text-xl font-bold text-[#362019]">
                Payment Ledger &amp; Partial Splits
              </h2>
              {orders.slice(0, 6).map((ord) => {
                const paidPartials =
                  ord.partialPayments?.reduce((s, p) => s + p.amount, 0) ?? 0;
                return (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#362019]/8 bg-white p-3.5 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#362019]">
                        #{ord.orderNumber}
                      </span>{" "}
                      • {ord.customer.name || "Guest"} •{" "}
                      <span className="uppercase">{ord.paymentMethod}</span>
                      {paidPartials > 0 && (
                        <span className="ml-2 font-semibold text-emerald-700">
                          (Partial: {formatPrice(paidPartials)} /{" "}
                          {formatPrice(ord.totalAmount)})
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          ord.paymentStatus === "paid" ? "cream" : "golden"
                        }
                      >
                        {ord.paymentStatus === "paid" ? "Paid" : "Pending"}
                      </Badge>
                      <span className="font-bold text-[#7C1835]">
                        {formatPrice(ord.totalAmount)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card space-y-3">
              <h2 className="font-display text-xl font-bold text-[#362019]">
                Refund History ({refunds.length})
              </h2>
              {refunds.map((rf) => (
                <div
                  key={rf.id}
                  className="flex items-center justify-between rounded-2xl border border-[#362019]/8 bg-[#FFF0E5]/60 p-3.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#362019]">
                      {rf.orderOrSessionRef} • {rf.customerName}
                    </p>
                    <p className="text-[#6E5248]">{rf.reason}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#7C1835]">
                      -{formatPrice(rf.amount)}
                    </p>
                    <p className="text-[10px] uppercase text-emerald-800">
                      {rf.status} ({rf.method})
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <form
              onSubmit={handleRecordPartial}
              className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card space-y-3"
            >
              <h3 className="font-display text-lg font-bold text-[#362019]">
                Record Partial Payment
              </h3>
              <select
                value={partialOrderId}
                onChange={(e) => setPartialOrderId(e.target.value)}
                className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
              >
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    #{o.orderNumber} ({formatPrice(o.totalAmount)})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={partialAmount}
                  onChange={(e) => setPartialAmount(e.target.value)}
                  className="rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
                  placeholder="Amount ₹"
                />
                <select
                  value={partialMethod}
                  onChange={(e) =>
                    setPartialMethod(e.target.value as PaymentMethod)
                  }
                  className="rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
                >
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="cash">Cash</option>
                </select>
              </div>
              <Button type="submit" variant="outline" size="sm" className="w-full">
                Add Partial Payment
              </Button>
            </form>

            <form
              onSubmit={handleIssueRefund}
              className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-editorial space-y-3"
            >
              <h3 className="font-display text-lg font-bold text-[#362019]">
                Issue Refund
              </h3>
              <input
                type="text"
                value={refundRef}
                onChange={(e) => setRefundRef(e.target.value)}
                placeholder="Order / Session Ref (e.g. #BB-4812) *"
                className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs"
              />
              <input
                type="text"
                value={refundCustomer}
                onChange={(e) => setRefundCustomer(e.target.value)}
                placeholder="Customer Name *"
                className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  placeholder="Amount ₹"
                  className="rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
                />
                <select
                  value={refundMethod}
                  onChange={(e) =>
                    setRefundMethod(e.target.value as PaymentMethod)
                  }
                  className="rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
                >
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="cash">Cash</option>
                </select>
              </div>
              <input
                type="text"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Reason"
                className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs"
              />
              <Button type="submit" variant="primary" size="sm" className="w-full">
                <RotateCcw className="h-3.5 w-3.5" />
                Process Refund
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* Expenses Tab */}
      {tab === "expenses" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-4 shadow-card"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#362019]">
                      {exp.title}
                    </span>
                    <Badge variant="cream">{exp.category}</Badge>
                  </div>
                  <p className="text-xs text-[#6E5248] mt-0.5">
                    Paid to {exp.paidTo} • {exp.date} •{" "}
                    {exp.paymentMode.replace("_", " ")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-display text-lg font-bold text-[#7C1835]">
                    {formatPrice(exp.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await expenseService.deleteExpense(exp.id);
                      pushToast({ title: "Expense removed", tone: "warning" });
                    }}
                    aria-label={`Delete ${exp.title}`}
                    className="rounded-full p-2 text-[#6E5248] hover:text-[#7C1835] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddExpense}
            className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-editorial space-y-3 lg:col-span-4 h-fit"
          >
            <h2 className="font-display text-xl font-bold text-[#362019]">
              Log New Expense
            </h2>
            <input
              type="text"
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="Expense Title *"
              className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
            <select
              value={expCategory}
              onChange={(e) =>
                setExpCategory(e.target.value as ExpenseCategory)
              }
              className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="Amount ₹"
              className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              value={expPaidTo}
              onChange={(e) => setExpPaidTo(e.target.value)}
              placeholder="Vendor / Recipient *"
              className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
            <select
              value={expMode}
              onChange={(e) =>
                setExpMode(e.target.value as ExpenseRecord["paymentMode"])
              }
              className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs"
            >
              <option value="bank_transfer">Bank Transfer</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="cash">Cash</option>
            </select>
            <Button type="submit" variant="primary" size="md" className="w-full">
              <Plus className="h-4 w-4" />
              Save Expense
            </Button>
          </form>
        </div>
      )}

      {/* GST Invoices Tab */}
      {tab === "invoices" && (
        <div className="space-y-3">
          {sessions.map((session) => {
            const bill = sessionBills[session.id];
            if (!bill) return null;
            return (
              <div
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg font-bold text-[#362019]">
                      GST Invoice • #{session.sessionCode}
                    </span>
                    <Badge variant="cream">Table {session.tableNumber}</Badge>
                    <Badge
                      variant={
                        session.status === "paid" || session.status === "closed"
                          ? "golden"
                          : "burgundy"
                      }
                    >
                      {session.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#6E5248] mt-1">
                    {bill.orderCount} orders • Subtotal {formatPrice(bill.subtotal)} •
                    GST 5%: {formatPrice(bill.taxAmount)} •{" "}
                    {formatTimeAgoOrClock(session.updatedAt)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-display text-xl font-bold text-[#7C1835]">
                    {formatPrice(bill.totalPayable)}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      printConsolidatedReceipt(
                        bill,
                        null,
                        session.guestName,
                        session.guestPhone
                      )
                    }
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print GST Invoice
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminFinancePage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-[#6E5248]">Loading finance desk...</div>
      }
    >
      <FinanceContent />
    </Suspense>
  );
}
