"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { orderService } from "@/services";
import { useOrderStore } from "@/store";
import { Order, OrderStatus } from "@/types";

export function useOrderTracking(orderId: string) {
  const activeOrder = useOrderStore((s) => s.activeOrder);
  const recentOrders = useOrderStore((s) => s.recentOrders);
  const updateActiveOrder = useOrderStore((s) => s.updateActiveOrder);

  const [order, setOrder] = useState<Order | null>(() => {
    if (activeOrder?.id === orderId || activeOrder?.orderNumber === orderId) {
      return activeOrder;
    }
    return (
      recentOrders.find((o) => o.id === orderId || o.orderNumber === orderId) ??
      null
    );
  });
  const [loading, setLoading] = useState(!order);
  const [error, setError] = useState<string | null>(null);

  const orderRef = useRef<Order | null>(order);
  useEffect(() => {
    orderRef.current = order;
  }, [order]);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await orderService.getOrderById(orderId);
      setOrder(res.data);
      updateActiveOrder(res.data);
      setError(null);
    } catch (err) {
      if (!orderRef.current) {
        setError(err instanceof Error ? err.message : "Order not found.");
      }
    } finally {
      setLoading(false);
    }
  }, [orderId, updateActiveOrder]);

  const refreshStatus = useCallback(
    async (overrideStatus?: OrderStatus) => {
      try {
        const res = await orderService.getOrderStatus(orderId, overrideStatus);
        const current = orderRef.current;
        if (!current) return;

        const next: Order = {
          ...current,
          status: res.data.status,
          timeline: res.data.timeline,
          updatedAt: res.data.updatedAt,
        };
        setOrder(next);
        updateActiveOrder(next);
      } catch {
        // Keep current view if order is only in memory
      }
    },
    [orderId, updateActiveOrder]
  );

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const currentStatus = order?.status;

  // Simulated kitchen progress updates every 5 seconds until served
  useEffect(() => {
    if (!currentStatus || currentStatus === "served") return;

    const interval = setInterval(() => {
      refreshStatus();
    }, 5000);

    return () => clearInterval(interval);
  }, [currentStatus, refreshStatus]);

  return {
    order,
    loading,
    error,
    refreshStatus,
  };
}
