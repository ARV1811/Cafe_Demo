"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  QrCode,
  Receipt,
  ReceiptText,
  UtensilsCrossed,
} from "lucide-react";
import { useOrderStore, useTableStore } from "@/store";
import { useTableSession } from "@/features/table-order/useTableSession";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge, Button, EmptyState } from "@/components/ui";

function OrdersListContent() {
  const recentOrders = useOrderStore((s) => s.recentOrders);
  const tableNumber = useTableStore((s) => s.tableNumber);
  const activeSession = useTableStore((s) => s.activeSession);
  const { sessionBill } = useTableSession();

  const displayedOrders =
    sessionBill && sessionBill.orders.length > 0
      ? sessionBill.orders
      : recentOrders;

  const continueHref = tableNumber
    ? `/menu?table=${encodeURIComponent(tableNumber)}`
    : "/menu";

  return (
    <div className="min-h-[80vh] bg-[#FFFBF7] pt-28 pb-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C1835]">
              Kitchen Live Updates
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold text-[#362019] sm:text-4xl">
              {activeSession
                ? `Table ${activeSession.tableNumber} `
                : "Your Recent "}
              <span className="font-script font-normal text-[#7C1835]">
                Orders
              </span>
            </h1>
          </div>

          <Link href={continueHref}>
            <Button variant="primary" size="md">
              <UtensilsCrossed className="h-4 w-4" />
              Continue Ordering
            </Button>
          </Link>
        </div>

        {/* Active Dining Session Summary Bar */}
        {activeSession && sessionBill && sessionBill.orderCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#7C1835]/20 bg-[#7C1835] p-5 text-[#FFFBF7] shadow-burgundy">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#F6D398]">
                Active Dining Session #{activeSession.sessionCode}
              </p>
              <p className="mt-1 font-display text-2xl font-bold">
                {sessionBill.orderCount} Orders • {sessionBill.totalItemsCount}{" "}
                Items • Running Total {formatPrice(sessionBill.totalPayable)}
              </p>
            </div>
            <Link
              href={`/billing?session=${encodeURIComponent(activeSession.id)}`}
            >
              <Button variant="secondary" size="md">
                <Receipt className="h-4 w-4" />
                Complete Dining &amp; Pay Bill
              </Button>
            </Link>
          </div>
        )}

        {displayedOrders.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={<ReceiptText className="h-6 w-6" />}
              title="No active orders yet"
              description="Once you place a table or takeaway order, you can follow every stage live from the kitchen here."
              actionLabel="Browse Menu"
              onAction={() => {
                window.location.href = continueHref;
              }}
            />
          </div>
        ) : (
          <div className="space-y-4">
            {displayedOrders.map((order) => (
              <Link
                key={order.id}
                href={`/orders/${order.id}`}
                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#362019]/10 bg-[#FFF0E5]/55 p-5 shadow-card transition-all hover:border-[#7C1835]/40"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display text-lg font-bold text-[#362019]">
                      Order #{order.orderNumber}
                    </span>
                    <Badge variant="burgundy">
                      {order.status.replace("_", " ")}
                    </Badge>
                    {order.diningSessionId && (
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#6E5248]">
                        Pay at End
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#6E5248]">
                    {order.tableNumber && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#7C1835]">
                        <QrCode className="h-3.5 w-3.5" />
                        Table {order.tableNumber}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Placed at {formatTimeAgoOrClock(order.createdAt)}
                    </span>
                    <span>
                      {order.items.reduce((s, i) => s + i.quantity, 0)} items
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-display text-lg font-bold text-[#7C1835]">
                    {formatPrice(order.totalAmount)}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#362019]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrdersListPage() {
  return (
    <Suspense fallback={<div className="pt-28 px-6">Loading orders...</div>}>
      <OrdersListContent />
    </Suspense>
  );
}
