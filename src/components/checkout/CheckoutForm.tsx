"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "motion/react";
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  MessageCircle,
  QrCode,
  ShoppingBag,
  Smartphone,
  Truck,
  Utensils,
} from "lucide-react";
import { checkoutFormSchema, CheckoutFormValues } from "@/lib/validation";
import { useCartStore, useTableStore } from "@/store";
import { useOrderSubmission } from "@/features/ordering/useOrderSubmission";
import { useCartTotals } from "@/features/cart/useCartTotals";
import { formatPrice } from "@/lib/formatters";
import { Button, ErrorState } from "@/components/ui";
import { cn } from "@/lib/utils";
import { DiningMode } from "@/types";

const DINING_OPTIONS: Array<{
  id: DiningMode;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "dine_in", label: "Table Service", desc: "Served to your table", icon: Utensils },
  { id: "takeaway", label: "Takeaway", desc: "Pickup at counter", icon: ShoppingBag },
  { id: "delivery", label: "Delivery", desc: "Local courier", icon: Truck },
];

const PAYMENT_OPTIONS: Array<{
  id: CheckoutFormValues["paymentMethod"];
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "upi", label: "UPI / Instant QR", subtitle: "Pay via UPI app & get WhatsApp bill", icon: Smartphone },
  { id: "card", label: "Card (Simulated)", subtitle: "Credit or debit instant receipt", icon: CreditCard },
  { id: "cash", label: "Cash", subtitle: "Pay at table / counter + WhatsApp bill", icon: Banknote },
];

export function CheckoutForm() {
  const tableNumber = useTableStore((s) => s.tableNumber);
  const diningMode = useCartStore((s) => s.diningMode);
  const setDiningMode = useCartStore((s) => s.setDiningMode);
  const totals = useCartTotals();
  const { submitOrder, submitting, paymentStage, submitError } =
    useOrderSubmission();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      diningMode: tableNumber ? "dine_in" : diningMode,
      tableNumber: tableNumber ?? "",
      customerName: "",
      phone: "",
      email: "",
      address: "",
      orderInstructions: "",
      paymentMethod: "upi",
    },
  });

  const watchedDiningMode = watch("diningMode");
  const watchedPayment = watch("paymentMethod");

  useEffect(() => {
    if (tableNumber) {
      setValue("tableNumber", tableNumber);
      setValue("diningMode", "dine_in");
      setDiningMode("dine_in");
    }
  }, [tableNumber, setValue, setDiningMode]);

  const onSelectDiningMode = (mode: DiningMode) => {
    setValue("diningMode", mode, { shouldValidate: true });
    setDiningMode(mode);
  };

  return (
    <>
      <form onSubmit={handleSubmit(submitOrder)} className="space-y-6">
        {submitError && <ErrorState message={submitError} />}

        {/* 1. Dining Mode */}
        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card sm:p-6">
          <h2 className="font-display text-xl font-bold text-[#362019]">
            1. Dining Option
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {DINING_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = watchedDiningMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectDiningMode(opt.id)}
                  className={cn(
                    "flex flex-col items-start rounded-2xl border p-4 text-left transition-all cursor-pointer",
                    active
                      ? "border-[#7C1835] bg-[#FFF0E5] shadow-xs"
                      : "border-[#362019]/12 bg-white hover:border-[#7C1835]/35"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5",
                      active ? "text-[#7C1835]" : "text-[#6E5248]"
                    )}
                  />
                  <span className="mt-2.5 text-sm font-bold text-[#362019]">
                    {opt.label}
                  </span>
                  <span className="text-xs text-[#6E5248]">{opt.desc}</span>
                </button>
              );
            })}
          </div>

          {watchedDiningMode === "dine_in" && (
            <div className="mt-4">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#362019]">
                <QrCode className="h-3.5 w-3.5 text-[#7C1835]" />
                Table Number *
              </label>
              <input
                type="text"
                {...register("tableNumber")}
                placeholder="e.g. T12"
                className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm font-semibold uppercase text-[#362019] focus:border-[#7C1835] focus:outline-none"
              />
              {errors.tableNumber && (
                <p className="mt-1 text-xs text-[#7C1835]">
                  {errors.tableNumber.message}
                </p>
              )}
            </div>
          )}

          {watchedDiningMode === "delivery" && (
            <div className="mt-4">
              <label className="text-xs font-semibold text-[#362019]">
                Delivery Address *
              </label>
              <input
                type="text"
                {...register("address")}
                placeholder="Street, apartment / suite, landmark"
                className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
              />
              {errors.address && (
                <p className="mt-1 text-xs text-[#7C1835]">
                  {errors.address.message}
                </p>
              )}
            </div>
          )}
        </div>

        {/* 2. Guest Name & WhatsApp Number (Required Before Payment) */}
        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#362019]">
                2. Your Name &amp; WhatsApp Number *
              </h2>
              <p className="text-xs text-[#6E5248]">
                Required before payment — your itemized bill will automatically be shared on WhatsApp.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800">
              <MessageCircle className="h-3.5 w-3.5" />
              Auto WhatsApp Bill
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-[#362019]">
                Full Name *
              </label>
              <input
                type="text"
                {...register("customerName")}
                placeholder="e.g. Amit Patel"
                className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
              />
              {errors.customerName && (
                <p className="mt-1 text-xs text-[#7C1835]">
                  {errors.customerName.message}
                </p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-[#362019]">
                Mobile / WhatsApp Number *
              </label>
              <input
                type="tel"
                {...register("phone")}
                placeholder="+91 98765 43210"
                className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-[#7C1835]">
                  {errors.phone.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#362019]">
              Order Instructions (Optional)
            </label>
            <textarea
              rows={2}
              {...register("orderInstructions")}
              placeholder="Allergies, extra napkins, cutlery preferences, or celebration note..."
              className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
            />
            {errors.orderInstructions && (
              <p className="mt-1 text-xs text-[#7C1835]">
                {errors.orderInstructions.message}
              </p>
            )}
          </div>
        </div>

        {/* 3. Payment Option */}
        <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#362019]">
              3. Payment &amp; Instant Bill
            </h2>
            <span className="rounded-full bg-[#FFF0E5] px-3 py-1 text-[11px] font-semibold text-[#7C1835]">
              Simulated Payment
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {PAYMENT_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = watchedPayment === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setValue("paymentMethod", opt.id)}
                  className={cn(
                    "flex flex-col items-start rounded-2xl border p-4 text-left transition-all cursor-pointer",
                    active
                      ? "border-[#7C1835] bg-[#FFF0E5] shadow-xs"
                      : "border-[#362019]/12 bg-white hover:border-[#7C1835]/35"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5",
                      active ? "text-[#7C1835]" : "text-[#6E5248]"
                    )}
                  />
                  <span className="mt-2.5 text-sm font-bold text-[#362019]">
                    {opt.label}
                  </span>
                  <span className="text-[11px] text-[#6E5248]">
                    {opt.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={submitting}
          className="w-full py-4 text-base"
        >
          {submitting
            ? "Confirming Payment & Sending Bill..."
            : `Pay & Place Order • ${formatPrice(totals.total)}`}
        </Button>
      </form>

      {/* Simulated Payment Verification Overlay */}
      <AnimatePresence>
        {paymentStage !== "idle" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#362019]/60 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full max-w-sm rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-7 text-center shadow-editorial space-y-4"
            >
              {paymentStage === "processing_payment" ? (
                <>
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0E5] text-[#7C1835]">
                    <Loader2 className="h-7 w-7 animate-spin" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#362019]">
                    Processing Payment...
                  </h3>
                  <p className="text-xs text-[#6E5248]">
                    Verifying {formatPrice(totals.total)} via{" "}
                    {watchedPayment.toUpperCase()} and preparing your WhatsApp bill.
                  </p>
                </>
              ) : (
                <>
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#362019]">
                    Payment Successful!
                  </h3>
                  <p className="text-xs text-[#6E5248]">
                    Sending your bill to WhatsApp and loading your kitchen tracker &amp; wait-time games...
                  </p>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
