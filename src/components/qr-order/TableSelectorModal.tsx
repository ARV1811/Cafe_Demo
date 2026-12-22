"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { QrCode, Sparkles, Users, X } from "lucide-react";
import { TABLES } from "@/data";
import { useTableStore, useCartStore, useUIStore } from "@/store";
import { tableService } from "@/services";
import { Button } from "@/components/ui";
import { TableQrCode } from "@/components/qr-order/TableQrCode";
import { cn } from "@/lib/utils";

export function TableSelectorModal() {
  const router = useRouter();
  const isOpen = useUIStore((s) => s.isTableModalOpen);
  const closeModal = useUIStore((s) => s.closeTableModal);
  const pushToast = useUIStore((s) => s.pushToast);

  const currentTable = useTableStore((s) => s.tableNumber);
  const setTableSession = useTableStore((s) => s.setTableSession);
  const clearTableSession = useTableStore((s) => s.clearTableSession);
  const setDiningMode = useCartStore((s) => s.setDiningMode);

  const [customCode, setCustomCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const previewTable = currentTable || "T12";

  const handleSelectTable = async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setSubmitting(true);
    try {
      const res = await tableService.getTableDetails(clean);
      setTableSession(res.data.tableNumber, res.data, true);
      setDiningMode("dine_in");
      pushToast({
        title: `Table ${res.data.tableNumber} Connected`,
        description: `${res.data.zone} • Ready for instant table ordering.`,
        tone: "success",
      });
      closeModal();
      router.push(`/menu?table=${encodeURIComponent(res.data.tableNumber)}`);
    } finally {
      setSubmitting(false);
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
            onClick={closeModal}
            className="fixed inset-0 z-[80] bg-[#362019]/50 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-4 top-1/2 z-[85] mx-auto max-w-lg -translate-y-1/2 overflow-hidden rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-editorial"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF0E5] text-[#7C1835]">
                  <QrCode className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-xl font-bold text-[#362019]">
                    QR Table Ordering
                  </h3>
                  <p className="text-xs text-[#6E5248]">
                    Simulate scanning a cafe table tent or enter your table number.
                  </p>
                </div>
              </div>
              <button
                onClick={closeModal}
                aria-label="Close table selector"
                className="rounded-full p-2 text-[#6E5248] hover:bg-[#FFF0E5] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {TABLES.map((table) => {
                const active = currentTable === table.tableNumber;
                return (
                  <button
                    key={table.id}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSelectTable(table.tableNumber)}
                    className={cn(
                      "rounded-2xl border p-3 text-left transition-all cursor-pointer",
                      active
                        ? "border-[#7C1835] bg-[#7C1835] text-[#FFFBF7] shadow-burgundy"
                        : "border-[#362019]/12 bg-[#FFF0E5]/55 text-[#362019] hover:border-[#7C1835]/50"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-base font-bold">
                        {table.tableNumber}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 text-[10px] font-medium",
                          active ? "text-[#F6D398]" : "text-[#6E5248]"
                        )}
                      >
                        <Users className="h-3 w-3" />
                        {table.seats}
                      </span>
                    </div>
                    <p
                      className={cn(
                        "mt-1 text-[11px]",
                        active ? "text-[#FFF0E5]/85" : "text-[#6E5248]"
                      )}
                    >
                      {table.zone}
                    </p>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSelectTable(customCode);
              }}
              className="mt-5 flex items-center gap-2"
            >
              <input
                type="text"
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                placeholder="Or enter table code (e.g. T12)"
                className="flex-1 rounded-full border border-[#362019]/15 bg-white px-4 py-2.5 text-sm text-[#362019] placeholder:text-[#6E5248]/60 focus:border-[#7C1835] focus:outline-none"
              />
              <Button type="submit" variant="primary" size="md" disabled={submitting || !customCode.trim()}>
                Connect
              </Button>
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#362019]/10 pt-4 text-xs text-[#6E5248]">
              <button
                type="button"
                onClick={() => setShowQr((v) => !v)}
                className="inline-flex items-center gap-1.5 font-semibold text-[#7C1835] underline cursor-pointer"
              >
                <QrCode className="h-3.5 w-3.5" />
                {showQr ? "Hide Mobile QR" : `Show QR for Table ${previewTable}`}
              </button>
              {currentTable ? (
                <button
                  type="button"
                  onClick={() => {
                    clearTableSession();
                    closeModal();
                  }}
                  className="font-semibold text-[#7C1835] underline cursor-pointer"
                >
                  Clear Table
                </button>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-[#7C1835]" />
                  No app download needed
                </span>
              )}
            </div>

            {showQr && (
              <div className="mt-4 rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/70 p-4">
                <TableQrCode
                  qrPath={`/menu?table=${encodeURIComponent(previewTable)}`}
                  tableNumber={previewTable}
                />
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
