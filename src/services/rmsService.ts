import { cafeRepository } from "@/repositories/cafeRepository";
import { ServiceError } from "@/services/api/apiClient";
import {
  ApiResponse,
  AttendanceRecord,
  AttendanceStatus,
  ExpenseRecord,
  Ingredient,
  PaymentMethod,
  PurchaseOrder,
  PurchaseOrderStatus,
  RefundRecord,
  Reservation,
  ReservationStatus,
  Supplier,
} from "@/types";
import { simulateNetworkDelay } from "./mock/mockDelay";

export const reservationService = {
  async getReservations(): Promise<ApiResponse<Reservation[]>> {
    await simulateNetworkDelay(90);
    const list = [...cafeRepository.getSnapshot().reservations].sort(
      (a, b) =>
        new Date(a.reservedAt).getTime() - new Date(b.reservedAt).getTime()
    );
    return {
      success: true,
      data: list,
      meta: { timestamp: new Date().toISOString(), total: list.length },
    };
  },

  async createReservation(
    input: Omit<Reservation, "id" | "createdAt" | "status">
  ): Promise<ApiResponse<Reservation>> {
    await simulateNetworkDelay(120);
    const created: Reservation = {
      ...input,
      id: `res_${Date.now().toString(36)}`,
      status: "confirmed",
      createdAt: new Date().toISOString(),
    };
    cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      reservations: [created, ...prev.reservations],
      tables: prev.tables.map((t) =>
        t.id === input.tableId && t.status === "available"
          ? { ...t, status: "reserved" }
          : t
      ),
    }));
    return {
      success: true,
      data: created,
      message: `Reservation confirmed for ${created.guestName}.`,
      meta: { timestamp: created.createdAt },
    };
  },

  async updateReservationStatus(
    id: string,
    status: ReservationStatus
  ): Promise<ApiResponse<Reservation[]>> {
    await simulateNetworkDelay(100);
    const next = cafeRepository.updateSnapshot((prev) => {
      const target = prev.reservations.find((r) => r.id === id);
      return {
        ...prev,
        reservations: prev.reservations.map((r) =>
          r.id === id ? { ...r, status } : r
        ),
        tables:
          target && status === "seated"
            ? prev.tables.map((t) =>
                t.id === target.tableId ? { ...t, status: "occupied" } : t
              )
            : target && (status === "completed" || status === "cancelled")
              ? prev.tables.map((t) =>
                  t.id === target.tableId && t.status === "reserved"
                    ? { ...t, status: "available" }
                    : t
                )
              : prev.tables,
      };
    });
    return {
      success: true,
      data: next.reservations,
      meta: { timestamp: new Date().toISOString() },
    };
  },
};

export const inventoryService = {
  async getInventorySnapshot(): Promise<
    ApiResponse<{
      ingredients: Ingredient[];
      suppliers: Supplier[];
      purchaseOrders: PurchaseOrder[];
    }>
  > {
    await simulateNetworkDelay(90);
    const snap = cafeRepository.getSnapshot();
    return {
      success: true,
      data: {
        ingredients: snap.ingredients,
        suppliers: snap.suppliers,
        purchaseOrders: snap.purchaseOrders,
      },
      meta: { timestamp: new Date().toISOString() },
    };
  },

  async addIngredient(
    input: Omit<Ingredient, "id" | "lastUpdated" | "wastageLogged">
  ): Promise<ApiResponse<Ingredient[]>> {
    await simulateNetworkDelay(110);
    const nextItem: Ingredient = {
      ...input,
      id: `ing_${Date.now().toString(36)}`,
      wastageLogged: 0,
      lastUpdated: new Date().toISOString(),
    };
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      ingredients: [nextItem, ...prev.ingredients],
    }));
    return {
      success: true,
      data: next.ingredients,
      meta: { timestamp: nextItem.lastUpdated },
    };
  },

  async adjustStock(
    id: string,
    delta: number,
    wastageDelta = 0
  ): Promise<ApiResponse<Ingredient[]>> {
    await simulateNetworkDelay(90);
    const now = new Date().toISOString();
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((ing) =>
        ing.id === id
          ? {
              ...ing,
              currentStock: Math.max(0, Number((ing.currentStock + delta).toFixed(2))),
              wastageLogged: Math.max(
                0,
                Number((ing.wastageLogged + wastageDelta).toFixed(2))
              ),
              lastUpdated: now,
            }
          : ing
      ),
    }));
    return {
      success: true,
      data: next.ingredients,
      meta: { timestamp: now },
    };
  },

  async addSupplier(
    input: Omit<Supplier, "id" | "isActive">
  ): Promise<ApiResponse<Supplier[]>> {
    await simulateNetworkDelay(100);
    const created: Supplier = {
      ...input,
      id: `sup_${Date.now().toString(36)}`,
      isActive: true,
    };
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      suppliers: [created, ...prev.suppliers],
    }));
    return {
      success: true,
      data: next.suppliers,
      meta: { timestamp: new Date().toISOString() },
    };
  },

  async createPurchaseOrder(
    input: Omit<PurchaseOrder, "id" | "poNumber" | "createdAt" | "status">
  ): Promise<ApiResponse<PurchaseOrder[]>> {
    await simulateNetworkDelay(120);
    const po: PurchaseOrder = {
      ...input,
      id: `po_${Date.now().toString(36)}`,
      poNumber: `PO-${new Date().getFullYear()}-${Math.floor(110 + Math.random() * 880)}`,
      status: "ordered",
      createdAt: new Date().toISOString(),
    };
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      purchaseOrders: [po, ...prev.purchaseOrders],
    }));
    return {
      success: true,
      data: next.purchaseOrders,
      meta: { timestamp: po.createdAt },
    };
  },

  async updatePurchaseOrderStatus(
    id: string,
    status: PurchaseOrderStatus
  ): Promise<ApiResponse<PurchaseOrder[]>> {
    await simulateNetworkDelay(110);
    const now = new Date().toISOString();
    const next = cafeRepository.updateSnapshot((prev) => {
      const target = prev.purchaseOrders.find((p) => p.id === id);
      const shouldCreditStock =
        target && target.status !== "received" && status === "received";

      const updatedIngredients = shouldCreditStock
        ? prev.ingredients.map((ing) => {
            const match = target.items.find((it) => it.ingredientId === ing.id);
            if (!match) return ing;
            return {
              ...ing,
              currentStock: Number((ing.currentStock + match.quantity).toFixed(2)),
              lastUpdated: now,
            };
          })
        : prev.ingredients;

      return {
        ...prev,
        ingredients: updatedIngredients,
        purchaseOrders: prev.purchaseOrders.map((p) =>
          p.id === id ? { ...p, status } : p
        ),
      };
    });
    return {
      success: true,
      data: next.purchaseOrders,
      meta: { timestamp: now },
    };
  },
};

export const expenseService = {
  async getExpenses(): Promise<ApiResponse<ExpenseRecord[]>> {
    await simulateNetworkDelay(90);
    return {
      success: true,
      data: cafeRepository.getSnapshot().expenses,
      meta: { timestamp: new Date().toISOString() },
    };
  },

  async addExpense(
    input: Omit<ExpenseRecord, "id" | "createdAt">
  ): Promise<ApiResponse<ExpenseRecord[]>> {
    await simulateNetworkDelay(100);
    const record: ExpenseRecord = {
      ...input,
      id: `exp_${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      expenses: [record, ...prev.expenses],
    }));
    return {
      success: true,
      data: next.expenses,
      meta: { timestamp: record.createdAt },
    };
  },

  async updateExpense(
    id: string,
    patch: Partial<ExpenseRecord>
  ): Promise<ApiResponse<ExpenseRecord[]>> {
    await simulateNetworkDelay(90);
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
    return {
      success: true,
      data: next.expenses,
      meta: { timestamp: new Date().toISOString() },
    };
  },

  async deleteExpense(id: string): Promise<ApiResponse<ExpenseRecord[]>> {
    await simulateNetworkDelay(90);
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
    return {
      success: true,
      data: next.expenses,
      meta: { timestamp: new Date().toISOString() },
    };
  },
};

export const attendanceService = {
  async getAttendance(): Promise<ApiResponse<AttendanceRecord[]>> {
    await simulateNetworkDelay(80);
    return {
      success: true,
      data: cafeRepository.getSnapshot().attendance,
      meta: { timestamp: new Date().toISOString() },
    };
  },

  async updateAttendanceStatus(
    id: string,
    status: AttendanceStatus
  ): Promise<ApiResponse<AttendanceRecord[]>> {
    await simulateNetworkDelay(90);
    const nowTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      attendance: prev.attendance.map((rec) =>
        rec.id === id
          ? {
              ...rec,
              status,
              checkInTime:
                status === "present" && !rec.checkInTime
                  ? nowTime
                  : rec.checkInTime,
              checkOutTime: status === "checked_out" ? nowTime : rec.checkOutTime,
            }
          : rec
      ),
    }));
    return {
      success: true,
      data: next.attendance,
      meta: { timestamp: new Date().toISOString() },
    };
  },
};

export const financeService = {
  async getRefunds(): Promise<ApiResponse<RefundRecord[]>> {
    await simulateNetworkDelay(80);
    return {
      success: true,
      data: cafeRepository.getSnapshot().refunds,
      meta: { timestamp: new Date().toISOString() },
    };
  },

  async issueRefund(input: {
    orderOrSessionRef: string;
    customerName: string;
    amount: number;
    reason: string;
    method: PaymentMethod;
  }): Promise<ApiResponse<RefundRecord[]>> {
    await simulateNetworkDelay(110);
    if (input.amount <= 0) {
      throw new ServiceError({
        code: "INVALID_REFUND",
        message: "Refund amount must be greater than zero.",
        statusCode: 400,
      });
    }
    const created: RefundRecord = {
      ...input,
      id: `ref_${Date.now().toString(36)}`,
      status: "processed",
      createdAt: new Date().toISOString(),
    };
    const next = cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      refunds: [created, ...prev.refunds],
    }));
    return {
      success: true,
      data: next.refunds,
      message: `Refund processed for ${created.orderOrSessionRef}.`,
      meta: { timestamp: created.createdAt },
    };
  },

  async recordPartialOrderPayment(
    orderId: string,
    method: PaymentMethod,
    amount: number
  ): Promise<ApiResponse<void>> {
    await simulateNetworkDelay(100);
    const now = new Date().toISOString();
    cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) => {
        if (ord.id !== orderId && ord.orderNumber !== orderId) return ord;
        const partials = [
          ...(ord.partialPayments ?? []),
          { id: `pp_${Date.now().toString(36)}`, method, amount, paidAt: now },
        ];
        const totalPaid = partials.reduce((s, p) => s + p.amount, 0);
        return {
          ...ord,
          partialPayments: partials,
          paymentStatus: totalPaid >= ord.totalAmount ? "paid" : ord.paymentStatus,
          updatedAt: now,
        };
      }),
    }));
    return { success: true, data: undefined, meta: { timestamp: now } };
  },

  async awardLoyaltyPoints(
    customerId: string,
    pointsDelta: number
  ): Promise<ApiResponse<void>> {
    await simulateNetworkDelay(90);
    cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => {
        if (c.id !== customerId) return c;
        const nextPts = Math.max(0, (c.loyaltyPoints ?? 0) + pointsDelta);
        const tier =
          nextPts >= 1200 ? "Gold" : nextPts >= 600 ? "Silver" : "Bronze";
        return { ...c, loyaltyPoints: nextPts, rewardsTier: tier };
      }),
    }));
    return {
      success: true,
      data: undefined,
      meta: { timestamp: new Date().toISOString() },
    };
  },
};
