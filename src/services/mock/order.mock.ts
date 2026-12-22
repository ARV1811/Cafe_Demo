import {
  buildOrderTimeline,
  cafeRepository,
} from "@/repositories/cafeRepository";
import { ServiceError } from "@/services/api/apiClient";
import {
  ApiResponse,
  CreateOrderPayload,
  Order,
  OrderPriority,
  OrderStatus,
  OrderTimelineStep,
} from "@/types";
import { simulateNetworkDelay } from "./mockDelay";

export async function mockGetOrders(): Promise<ApiResponse<Order[]>> {
  await simulateNetworkDelay(120);
  const snapshot = cafeRepository.getSnapshot();
  const sorted = [...snapshot.orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return {
    success: true,
    data: sorted,
    meta: { timestamp: new Date().toISOString(), total: sorted.length },
  };
}

export interface KitchenQueuePayload {
  sequentialNewOrders: Order[];
  acceptedOrders: Order[];
  preparingOrders: Order[];
  readyOrders: Order[];
  servedOrders: Order[];
  cancelledOrders: Order[];
}

const PRIORITY_WEIGHT: Record<OrderPriority, number> = {
  urgent: 3,
  high: 2,
  normal: 1,
};

export async function mockGetKitchenQueue(): Promise<
  ApiResponse<KitchenQueuePayload>
> {
  await simulateNetworkDelay(100);
  const snapshot = cafeRepository.getSnapshot();

  // Sequential queue: priority override first, then strictly oldest-received first (FIFO)
  const sequentialNewOrders = snapshot.orders
    .filter((o) => o.status === "order_placed")
    .sort((a, b) => {
      const pDiff =
        PRIORITY_WEIGHT[b.priority ?? "normal"] -
        PRIORITY_WEIGHT[a.priority ?? "normal"];
      if (pDiff !== 0) return pDiff;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

  const sortFifo = (status: OrderStatus) =>
    snapshot.orders
      .filter((o) => o.status === status)
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );

  const sortLatest = (status: OrderStatus) =>
    snapshot.orders
      .filter((o) => o.status === status)
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );

  return {
    success: true,
    data: {
      sequentialNewOrders,
      acceptedOrders: sortFifo("accepted"),
      preparingOrders: sortFifo("preparing"),
      readyOrders: sortFifo("ready"),
      servedOrders: sortLatest("served"),
      cancelledOrders: sortLatest("cancelled"),
    },
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockCreateOrder(
  payload: CreateOrderPayload
): Promise<ApiResponse<Order>> {
  await simulateNetworkDelay(500);

  if (!payload.items.length) {
    throw new ServiceError({
      code: "EMPTY_CART",
      message: "Cannot place an order with an empty cart.",
      statusCode: 400,
    });
  }

  const now = new Date();
  const id = `ord_${Date.now().toString(36)}`;
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const orderNumber = `BB-${randomDigits}`;
  const estimatedPrepMinutes = payload.diningMode === "delivery" ? 28 : 14;

  const order: Order = {
    id,
    orderNumber,
    status: "order_placed",
    diningMode: payload.diningMode,
    tableNumber: payload.tableNumber,
    diningSessionId: payload.diningSessionId,
    customer: payload.customer,
    paymentMethod: payload.paymentMethod,
    paymentStatus: payload.paymentStatus ?? "paid",
    whatsappSharedAt:
      payload.paymentStatus === "pending_cash" ? undefined : now.toISOString(),
    priority: "normal",
    couponCode: payload.couponCode,
    orderInstructions: payload.orderInstructions,
    items: payload.items,
    subtotal: payload.subtotal,
    discountAmount: payload.discountAmount,
    taxAmount: payload.taxAmount,
    deliveryFee: payload.deliveryFee,
    totalAmount: payload.totalAmount,
    estimatedPrepMinutes,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    timeline: buildOrderTimeline("order_placed", now.toISOString()),
  };

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    orders: [order, ...prev.orders],
    tables: prev.tables.map((t) =>
      order.tableNumber && t.tableNumber === order.tableNumber
        ? { ...t, status: "occupied", activeOrderNumber: order.orderNumber }
        : t
    ),
  }));

  return {
    success: true,
    data: order,
    message: "Order sent to the kitchen.",
    meta: { timestamp: now.toISOString() },
  };
}

export async function mockGetOrderById(
  orderId: string
): Promise<ApiResponse<Order>> {
  await simulateNetworkDelay(120);

  const snapshot = cafeRepository.getSnapshot();
  const found = snapshot.orders.find(
    (o) => o.id === orderId || o.orderNumber === orderId
  );

  if (!found) {
    throw new ServiceError({
      code: "ORDER_NOT_FOUND",
      message: `We could not find order "${orderId}".`,
      statusCode: 404,
    });
  }

  return {
    success: true,
    data: found,
    meta: { timestamp: new Date().toISOString() },
  };
}

function mutateOrder(
  orderId: string,
  updater: (order: Order, now: string) => Order
): Order {
  let updatedOrder: Order | null = null;
  const now = new Date().toISOString();

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    orders: prev.orders.map((order) => {
      if (order.id !== orderId && order.orderNumber !== orderId) return order;
      updatedOrder = updater(order, now);
      return updatedOrder;
    }),
  }));

  if (!updatedOrder) {
    throw new ServiceError({
      code: "ORDER_NOT_FOUND",
      message: `Order "${orderId}" not found.`,
      statusCode: 404,
    });
  }

  return updatedOrder;
}

export async function mockUpdateOrderStatus(
  orderId: string,
  status: OrderStatus,
  meta?: { chefId?: string; chefName?: string; cancelReason?: string }
): Promise<ApiResponse<Order>> {
  await simulateNetworkDelay(130);

  const updated = mutateOrder(orderId, (order, now) => {
    const next: Order = {
      ...order,
      status,
      updatedAt: now,
      timeline: buildOrderTimeline(status, order.createdAt),
    };
    if (status === "accepted") {
      next.acceptedAt = order.acceptedAt ?? now;
      if (meta?.chefId) next.assignedChefId = meta.chefId;
      if (meta?.chefName) next.assignedChefName = meta.chefName;
    }
    if (status === "preparing") {
      next.acceptedAt = order.acceptedAt ?? now;
      next.preparingStartedAt = order.preparingStartedAt ?? now;
    }
    if (status === "ready") {
      next.readyAt = order.readyAt ?? now;
    }
    if (status === "served") {
      next.servedAt = order.servedAt ?? now;
    }
    if (status === "cancelled") {
      next.cancelledAt = now;
      next.cancelReason = meta?.cancelReason || "Cancelled by authorized staff";
    }
    return next;
  });

  return {
    success: true,
    data: updated,
    message: `Order #${updated.orderNumber} marked ${status.replace("_", " ")}.`,
    meta: { timestamp: updated.updatedAt },
  };
}

export async function mockAssignChef(
  orderId: string,
  chefId: string
): Promise<ApiResponse<Order>> {
  await simulateNetworkDelay(120);
  const snapshot = cafeRepository.getSnapshot();
  const chef = snapshot.staff.find((s) => s.id === chefId);

  const updated = mutateOrder(orderId, (order, now) => ({
    ...order,
    assignedChefId: chefId,
    assignedChefName: chef?.name ?? "Kitchen Chef",
    updatedAt: now,
  }));

  return {
    success: true,
    data: updated,
    message: `Assigned ${updated.assignedChefName} to #${updated.orderNumber}.`,
    meta: { timestamp: updated.updatedAt },
  };
}

export async function mockUpdatePriority(
  orderId: string,
  priority: OrderPriority,
  reason?: string
): Promise<ApiResponse<Order>> {
  await simulateNetworkDelay(120);
  const updated = mutateOrder(orderId, (order, now) => ({
    ...order,
    priority,
    priorityReason: reason?.trim() || order.priorityReason,
    updatedAt: now,
  }));

  return {
    success: true,
    data: updated,
    message: `Order #${updated.orderNumber} priority set to ${priority}.`,
    meta: { timestamp: updated.updatedAt },
  };
}

export async function mockAssignWaiterToOrder(
  orderId: string,
  waiterId: string
): Promise<ApiResponse<Order>> {
  await simulateNetworkDelay(100);
  const snapshot = cafeRepository.getSnapshot();
  const waiter = snapshot.staff.find((s) => s.id === waiterId);

  const updated = mutateOrder(orderId, (order, now) => ({
    ...order,
    assignedWaiterId: waiterId,
    assignedWaiterName: waiter?.name ?? "Service Staff",
    updatedAt: now,
  }));

  return {
    success: true,
    data: updated,
    message: `Assigned ${updated.assignedWaiterName} to #${updated.orderNumber}.`,
    meta: { timestamp: updated.updatedAt },
  };
}

export async function mockNudgeKitchen(
  orderId: string
): Promise<ApiResponse<Order>> {
  await simulateNetworkDelay(100);
  const updated = mutateOrder(orderId, (order, now) => ({
    ...order,
    priority: order.priority === "urgent" ? "urgent" : "high",
    priorityReason: order.priorityReason || "Waiter requested kitchen check-in",
    kitchenNudgedAt: now,
    updatedAt: now,
  }));

  return {
    success: true,
    data: updated,
    message: `Kitchen notified about Order #${updated.orderNumber}.`,
    meta: { timestamp: updated.updatedAt },
  };
}

export async function mockGetOrderStatus(
  orderId: string,
  overrideStatus?: OrderStatus
): Promise<
  ApiResponse<{
    status: OrderStatus;
    timeline: OrderTimelineStep[];
    updatedAt: string;
  }>
> {
  await simulateNetworkDelay(140);

  const snapshot = cafeRepository.getSnapshot();
  const found = snapshot.orders.find(
    (o) => o.id === orderId || o.orderNumber === orderId
  );

  if (!found) {
    throw new ServiceError({
      code: "ORDER_NOT_FOUND",
      message: `We could not find order "${orderId}".`,
      statusCode: 404,
    });
  }

  let nextStatus = found.status;
  if (overrideStatus) {
    nextStatus = overrideStatus;
  } else if (found.status !== "cancelled") {
    const elapsedSeconds =
      (Date.now() - new Date(found.createdAt).getTime()) / 1000;
    if (elapsedSeconds >= 40) nextStatus = "served";
    else if (elapsedSeconds >= 26) nextStatus = "ready";
    else if (elapsedSeconds >= 12) nextStatus = "preparing";
    else if (elapsedSeconds >= 5) nextStatus = "accepted";
    else nextStatus = "order_placed";
  }

  const updatedTimeline = buildOrderTimeline(nextStatus, found.createdAt);
  const updatedAt = new Date().toISOString();

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    orders: prev.orders.map((o) =>
      o.id === found.id
        ? {
            ...o,
            status: nextStatus,
            timeline: updatedTimeline,
            updatedAt,
          }
        : o
    ),
  }));

  return {
    success: true,
    data: {
      status: nextStatus,
      timeline: updatedTimeline,
      updatedAt,
    },
    meta: { timestamp: updatedAt },
  };
}
