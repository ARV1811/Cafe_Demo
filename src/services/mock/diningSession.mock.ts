import { cafeRepository } from "@/repositories/cafeRepository";
import { ServiceError } from "@/services/api/apiClient";
import { mockCreateOrder } from "./order.mock";
import { simulateNetworkDelay } from "./mockDelay";
import {
  ApiResponse,
  ConsolidatedBill,
  CreateOrderPayload,
  DiningSession,
  Order,
  PaymentAttempt,
  PaymentMethod,
} from "@/types";

const SESSION_DURATION_MS = 4 * 60 * 60 * 1000; // 4 hours default table session window

function normalizeTableCode(tableIdOrNumber: string): string {
  return tableIdOrNumber.trim().toUpperCase();
}

export async function mockGetAllSessions(): Promise<ApiResponse<DiningSession[]>> {
  await simulateNetworkDelay(100);
  const snapshot = cafeRepository.getSnapshot();
  const sorted = [...snapshot.diningSessions].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
  return {
    success: true,
    data: sorted,
    meta: { timestamp: new Date().toISOString(), total: sorted.length },
  };
}

export async function mockGetActiveSession(
  tableId: string
): Promise<ApiResponse<DiningSession | null>> {
  await simulateNetworkDelay(110);

  const normalized = normalizeTableCode(tableId);
  const nowMs = Date.now();
  const snapshot = cafeRepository.getSnapshot();

  const match = snapshot.diningSessions.find(
    (s) =>
      (s.tableNumber.toUpperCase() === normalized ||
        s.tableId.toUpperCase() === normalized) &&
      (s.status === "active" || s.status === "bill_requested")
  );

  if (!match) {
    return {
      success: true,
      data: null,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  // Handle expired table QR sessions cleanly
  if (new Date(match.expiresAt).getTime() <= nowMs) {
    cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      diningSessions: prev.diningSessions.map((s) =>
        s.id === match.id ? { ...s, status: "expired" } : s
      ),
    }));
    return {
      success: true,
      data: null,
      message: "Previous dining session expired.",
      meta: { timestamp: new Date().toISOString() },
    };
  }

  return {
    success: true,
    data: match,
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockCreateSession(
  tableId: string
): Promise<ApiResponse<DiningSession>> {
  await simulateNetworkDelay(150);

  const normalized = normalizeTableCode(tableId);
  const existingRes = await mockGetActiveSession(normalized);
  if (existingRes.data) {
    return {
      success: true,
      data: existingRes.data,
      message: `Resumed active session #${existingRes.data.sessionCode}.`,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  const now = new Date();
  const seqSuffix = Math.floor(100 + Math.random() * 900);
  const sessionCode = `${normalized}-${seqSuffix}`;
  const snapshot = cafeRepository.getSnapshot();
  const matchedTable = snapshot.tables.find(
    (t) =>
      t.tableNumber.toUpperCase() === normalized ||
      t.id.toUpperCase() === normalized
  );

  const newSession: DiningSession = {
    id: `sess_${normalized}_${Date.now().toString(36)}`,
    sessionCode,
    tableId: matchedTable?.id ?? `custom-${normalized.toLowerCase()}`,
    tableNumber: matchedTable?.tableNumber ?? normalized,
    status: "active",
    orderIds: [],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_DURATION_MS).toISOString(),
  };

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    diningSessions: [newSession, ...prev.diningSessions],
    tables: prev.tables.map((t) =>
      t.tableNumber.toUpperCase() === newSession.tableNumber
        ? { ...t, status: "occupied" }
        : t
    ),
  }));

  return {
    success: true,
    data: newSession,
    message: `Started Table ${newSession.tableNumber} dining session.`,
    meta: { timestamp: now.toISOString() },
  };
}

export async function mockAddOrderToSession(
  sessionId: string,
  orderData: Omit<CreateOrderPayload, "diningMode" | "diningSessionId"> & {
    diningMode?: "dine_in";
  }
): Promise<ApiResponse<{ session: DiningSession; order: Order }>> {
  const snapshot = cafeRepository.getSnapshot();
  const session = snapshot.diningSessions.find(
    (s) => s.id === sessionId || s.sessionCode === sessionId
  );

  if (!session) {
    throw new ServiceError({
      code: "SESSION_NOT_FOUND",
      message: "Dining session not found. Please re-scan your table QR.",
      statusCode: 404,
    });
  }

  if (session.status === "closed" || session.status === "expired") {
    throw new ServiceError({
      code: "SESSION_INACTIVE",
      message: "This dining session is already closed or expired.",
      statusCode: 409,
    });
  }

  // Duplicate-submission protection (same item fingerprint within 2s)
  const latestOrderId = session.orderIds[session.orderIds.length - 1];
  if (latestOrderId) {
    const latestOrder = snapshot.orders.find((o) => o.id === latestOrderId);
    if (
      latestOrder &&
      Date.now() - new Date(latestOrder.createdAt).getTime() < 2000 &&
      latestOrder.subtotal === orderData.subtotal &&
      latestOrder.items.length === orderData.items.length
    ) {
      throw new ServiceError({
        code: "DUPLICATE_SUBMISSION",
        message: "Order already sent to the kitchen.",
        statusCode: 409,
      });
    }
  }

  // Create an independent kitchen ticket linked to this dining session
  const orderRes = await mockCreateOrder({
    ...orderData,
    diningMode: "dine_in",
    tableNumber: session.tableNumber,
    diningSessionId: session.id,
    paymentStatus: "pending_cash",
  });

  const createdOrder = orderRes.data;
  const nowIso = new Date().toISOString();
  let updatedSession: DiningSession = session;

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    diningSessions: prev.diningSessions.map((s) => {
      if (s.id !== session.id) return s;
      updatedSession = {
        ...s,
        status: "active",
        orderIds: [...s.orderIds, createdOrder.id],
        guestName:
          orderData.customer.name && orderData.customer.name !== "Table Guest"
            ? orderData.customer.name
            : s.guestName,
        guestPhone: orderData.customer.phone || s.guestPhone,
        updatedAt: nowIso,
      };
      return updatedSession;
    }),
  }));

  return {
    success: true,
    data: { session: updatedSession, order: createdOrder },
    message: `Order #${createdOrder.orderNumber} sent to kitchen.`,
    meta: { timestamp: nowIso },
  };
}

export async function mockGetSessionOrders(
  sessionId: string
): Promise<ApiResponse<Order[]>> {
  await simulateNetworkDelay(90);
  const snapshot = cafeRepository.getSnapshot();
  const session = snapshot.diningSessions.find(
    (s) => s.id === sessionId || s.sessionCode === sessionId
  );

  if (!session) {
    return {
      success: true,
      data: [],
      meta: { timestamp: new Date().toISOString(), total: 0 },
    };
  }

  const orders = snapshot.orders
    .filter(
      (o) => o.diningSessionId === session.id || session.orderIds.includes(o.id)
    )
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

  return {
    success: true,
    data: orders,
    meta: { timestamp: new Date().toISOString(), total: orders.length },
  };
}

export async function mockGetConsolidatedBill(
  sessionId: string,
  extraDiscount = 0,
  serviceChargeRate = 0
): Promise<ApiResponse<ConsolidatedBill>> {
  await simulateNetworkDelay(120);
  const snapshot = cafeRepository.getSnapshot();
  const session = snapshot.diningSessions.find(
    (s) => s.id === sessionId || s.sessionCode === sessionId
  );

  if (!session) {
    throw new ServiceError({
      code: "SESSION_NOT_FOUND",
      message: "Dining session could not be found.",
      statusCode: 404,
    });
  }

  const orders = snapshot.orders
    .filter(
      (o) =>
        (o.diningSessionId === session.id ||
          session.orderIds.includes(o.id)) &&
        o.status !== "cancelled"
    )
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

  const subtotal = Number(
    orders.reduce((sum, o) => sum + o.subtotal, 0).toFixed(2)
  );
  const orderDiscounts = Number(
    orders.reduce((sum, o) => sum + o.discountAmount, 0).toFixed(2)
  );
  const discountAmount = Math.min(
    subtotal,
    Number((orderDiscounts + extraDiscount).toFixed(2))
  );
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxRate = (snapshot.settings?.taxRatePercent ?? 5) / 100;
  const taxAmount = Number((taxable * taxRate).toFixed(2));
  const serviceCharge = Number((taxable * serviceChargeRate).toFixed(2));
  const totalPayable = Number((taxable + taxAmount + serviceCharge).toFixed(2));
  const totalItemsCount = orders.reduce(
    (sum, o) => sum + o.items.reduce((iSum, it) => iSum + it.quantity, 0),
    0
  );

  return {
    success: true,
    data: {
      session,
      orders,
      orderCount: orders.length,
      totalItemsCount,
      subtotal,
      discountAmount,
      taxAmount,
      serviceCharge,
      totalPayable,
    },
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockRequestFinalBill(
  sessionId: string
): Promise<ApiResponse<DiningSession>> {
  await simulateNetworkDelay(150);
  let updated: DiningSession | null = null;
  const now = new Date().toISOString();

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    diningSessions: prev.diningSessions.map((s) => {
      if (s.id !== sessionId && s.sessionCode !== sessionId) return s;
      updated = {
        ...s,
        status: s.status === "paid" || s.status === "closed" ? s.status : "bill_requested",
        updatedAt: now,
      };
      return updated;
    }),
  }));

  if (!updated) {
    throw new ServiceError({
      code: "SESSION_NOT_FOUND",
      message: "Dining session not found.",
      statusCode: 404,
    });
  }

  return {
    success: true,
    data: updated,
    message: "Final bill requested for table.",
    meta: { timestamp: now },
  };
}

export async function mockCloseSession(
  sessionId: string,
  options?: { releaseTable?: boolean; managerOverride?: boolean }
): Promise<ApiResponse<DiningSession>> {
  await simulateNetworkDelay(180);

  const snapshot = cafeRepository.getSnapshot();
  const target = snapshot.diningSessions.find(
    (s) => s.id === sessionId || s.sessionCode === sessionId
  );

  if (!target) {
    throw new ServiceError({
      code: "SESSION_NOT_FOUND",
      message: "Dining session not found.",
      statusCode: 404,
    });
  }

  // Operational rule: cannot close an unpaid session unless authorized manager overrides
  if (
    target.status !== "paid" &&
    target.status !== "closed" &&
    !options?.managerOverride
  ) {
    throw new ServiceError({
      code: "PAYMENT_REQUIRED",
      message: "Session must be verified as paid before closing.",
      statusCode: 402,
    });
  }

  const now = new Date().toISOString();
  let closedSession: DiningSession = target;

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    diningSessions: prev.diningSessions.map((s) => {
      if (s.id !== target.id) return s;
      closedSession = {
        ...s,
        status: "closed",
        closedAt: now,
        updatedAt: now,
      };
      return closedSession;
    }),
    tables: prev.tables.map((t) =>
      t.tableNumber === target.tableNumber && options?.releaseTable
        ? { ...t, status: "available", activeOrderNumber: undefined }
        : t
    ),
  }));

  return {
    success: true,
    data: closedSession,
    message: options?.releaseTable
      ? `Session #${target.sessionCode} closed & Table ${target.tableNumber} released.`
      : `Session #${target.sessionCode} closed.`,
    meta: { timestamp: now },
  };
}

export async function mockInitiatePayment(
  sessionId: string,
  amount: number,
  options?: {
    method?: PaymentMethod;
    customerName?: string;
    customerPhone?: string;
    simulateFailure?: boolean;
  }
): Promise<ApiResponse<PaymentAttempt>> {
  await simulateNetworkDelay(700);

  const snapshot = cafeRepository.getSnapshot();
  const session = snapshot.diningSessions.find(
    (s) => s.id === sessionId || s.sessionCode === sessionId
  );

  if (!session) {
    throw new ServiceError({
      code: "SESSION_NOT_FOUND",
      message: "Dining session not found.",
      statusCode: 404,
    });
  }

  // Prevent duplicate payment if already verified
  if (session.status === "paid" || session.status === "closed") {
    const existingPaid = snapshot.payments.find(
      (p) => p.sessionId === session.id && p.status === "verified"
    );
    if (existingPaid) {
      return {
        success: true,
        data: existingPaid,
        message: "This dining session has already been paid.",
        meta: { timestamp: new Date().toISOString() },
      };
    }
  }

  const now = new Date().toISOString();
  const method = options?.method ?? "upi";
  const paymentId = `pay_${Date.now().toString(36)}`;
  const referenceCode = `BBPAY-${Math.floor(100000 + Math.random() * 900000)}`;

  if (options?.simulateFailure) {
    const failedAttempt: PaymentAttempt = {
      id: paymentId,
      sessionId: session.id,
      amount,
      method,
      status: "failed",
      referenceCode,
      failureReason:
        "Payment gateway timed out or declined. Your orders are safe — please retry.",
      customerName: options.customerName,
      customerPhone: options.customerPhone,
      createdAt: now,
    };

    cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      payments: [failedAttempt, ...prev.payments],
    }));

    return {
      success: false,
      data: failedAttempt,
      message: failedAttempt.failureReason,
      meta: { timestamp: now },
    };
  }

  const verifiedPayment: PaymentAttempt = {
    id: paymentId,
    sessionId: session.id,
    amount,
    method,
    status: "verified",
    referenceCode,
    customerName: options?.customerName,
    customerPhone: options?.customerPhone,
    createdAt: now,
    verifiedAt: now,
  };

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    payments: [verifiedPayment, ...prev.payments],
    diningSessions: prev.diningSessions.map((s) =>
      s.id === session.id
        ? {
            ...s,
            status: "paid",
            paymentId: verifiedPayment.id,
            paymentMethod: method,
            guestName: options?.customerName || s.guestName,
            guestPhone: options?.customerPhone || s.guestPhone,
            updatedAt: now,
          }
        : s
    ),
    orders: prev.orders.map((o) =>
      o.diningSessionId === session.id || session.orderIds.includes(o.id)
        ? {
            ...o,
            paymentMethod: method,
            paymentStatus: "paid",
            whatsappSharedAt: now,
          }
        : o
    ),
  }));

  return {
    success: true,
    data: verifiedPayment,
    message: "Payment verified successfully.",
    meta: { timestamp: now },
  };
}

export async function mockGetPaymentStatus(
  paymentId: string
): Promise<ApiResponse<PaymentAttempt>> {
  await simulateNetworkDelay(150);
  const snapshot = cafeRepository.getSnapshot();
  const found = snapshot.payments.find((p) => p.id === paymentId);

  if (!found) {
    throw new ServiceError({
      code: "PAYMENT_NOT_FOUND",
      message: "Payment attempt not found.",
      statusCode: 404,
    });
  }

  return {
    success: true,
    data: found,
    meta: { timestamp: new Date().toISOString() },
  };
}
