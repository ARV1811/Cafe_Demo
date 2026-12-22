import { buildOrderTimeline, cafeRepository } from "@/repositories/cafeRepository";
import {
  CreateOrderPayload,
  DiningSession,
  Order,
  OrderStatus,
  ServiceRequestPriority,
  ServiceRequestRecord,
  ServiceRequestType,
  StaffMember,
  StaffRole,
  Table,
  WaiterNotificationRecord,
  WaiterPresence,
} from "@/types";

export interface WaiterSyncedSnapshot {
  tables: Table[];
  staff: StaffMember[];
  orders: Order[];
  diningSessions: DiningSession[];
  serviceRequests: ServiceRequestRecord[];
  notifications: WaiterNotificationRecord[];
  waiterPresence: Record<string, WaiterPresence>;
  escalationTimeoutSeconds: number;
  updatedAt: string;
}

export function playWaiterNotificationSound(priority: "normal" | "urgent" = "normal") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    const startFreq = priority === "urgent" ? 784 : 659.25;
    const endFreq = priority === "urgent" ? 1046.5 : 880;
    osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.44);
  } catch {
    // Web Audio may require prior gesture on mobile browsers
  }
}

export function triggerWaiterVibration() {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate([110, 60, 110]);
    } catch {
      // Ignore unsupported environments
    }
  }
}

export async function requestWaiterBrowserPush(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  return Notification.requestPermission();
}

export function showWaiterBrowserPush(title: string, body: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    new Notification(title, {
      body,
      icon: "/icon.png",
      tag: `brew-bite-${title}`,
    });
  } catch {
    // Silent fallback when OS blocks background notifications
  }
}

function mergeById<T extends { id: string }>(local: T[], remote: T[]): T[] {
  const map = new Map<string, T>();
  local.forEach((item) => map.set(item.id, item));
  remote.forEach((item) => {
    const existing = map.get(item.id);
    map.set(item.id, existing ? { ...existing, ...item } : item);
  });
  return Array.from(map.values());
}

export function reconcileWaiterSnapshotToRepo(data: WaiterSyncedSnapshot) {
  if (typeof window === "undefined") return;
  const current = cafeRepository.getSnapshot();

  const nextOrders = mergeById(current.orders, data.orders).map((ord) => ({
    ...ord,
    timeline:
      ord.timeline && ord.timeline.length > 0
        ? ord.timeline
        : buildOrderTimeline(ord.status, ord.createdAt),
  }));
  nextOrders.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const nextTables = current.tables.map((localTable) => {
    const remote = data.tables.find(
      (rt) =>
        rt.id === localTable.id ||
        rt.tableNumber.toUpperCase() === localTable.tableNumber.toUpperCase()
    );
    if (!remote) return localTable;
    return {
      ...localTable,
      assignedWaiterId: remote.assignedWaiterId ?? localTable.assignedWaiterId,
      assignedWaiterName:
        remote.assignedWaiterName ?? localTable.assignedWaiterName,
      status: remote.status ?? localTable.status,
      activeOrderNumber:
        remote.activeOrderNumber ?? localTable.activeOrderNumber,
    };
  });

  const nextSessions = mergeById(
    current.diningSessions,
    data.diningSessions
  ).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  const ordersSig = (list: Order[]) =>
    list
      .map(
        (o) =>
          `${o.id}:${o.status}:${o.updatedAt}:${o.items
            .map((i) => i.itemStatus ?? "")
            .join(",")}`
      )
      .join("|");
  const tablesSig = (list: Table[]) =>
    list
      .map(
        (t) =>
          `${t.id}:${t.status ?? ""}:${t.assignedWaiterId ?? ""}:${
            t.activeOrderNumber ?? ""
          }`
      )
      .join("|");
  const sessionsSig = (list: DiningSession[]) =>
    list
      .map((s) => `${s.id}:${s.status}:${s.orderIds.length}:${s.updatedAt}`)
      .join("|");

  if (
    ordersSig(current.orders) === ordersSig(nextOrders) &&
    tablesSig(current.tables) === tablesSig(nextTables) &&
    sessionsSig(current.diningSessions) === sessionsSig(nextSessions)
  ) {
    return;
  }

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    tables: nextTables,
    orders: nextOrders,
    diningSessions: nextSessions,
  }));
}

export const waiterService = {
  async fetchState(params?: {
    role?: StaffRole;
    waiterId?: string;
    table?: string;
    reconcile?: boolean;
  }): Promise<WaiterSyncedSnapshot> {
    const qs = new URLSearchParams();
    if (params?.role) qs.set("role", params.role);
    if (params?.waiterId) qs.set("waiterId", params.waiterId);
    if (params?.table) qs.set("table", params.table);

    const res = await fetch(`/api/waiter/state?${qs.toString()}`, {
      cache: "no-store",
    });
    const json = (await res.json()) as {
      success: boolean;
      data: WaiterSyncedSnapshot;
      message?: string;
    };
    if (!res.ok || !json.success) {
      throw new Error(json.message || "Failed to fetch waiter state.");
    }
    if (params?.reconcile !== false) {
      reconcileWaiterSnapshotToRepo(json.data);
    }
    return json.data;
  },

  async setPresence(input: {
    waiterId: string;
    isOnline: boolean;
    station?: string;
  }): Promise<Record<string, WaiterPresence>> {
    const res = await fetch("/api/waiter/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "presence", ...input }),
    });
    const json = (await res.json()) as {
      success: boolean;
      data: { waiterPresence: Record<string, WaiterPresence> };
      message?: string;
    };
    if (!res.ok || !json.success) {
      throw new Error(json.message || "Could not update waiter status.");
    }
    return json.data.waiterPresence;
  },

  async assignWaiterToTable(input: {
    tableNumberOrId: string;
    waiterId?: string;
    waiterName?: string;
  }): Promise<Table> {
    const res = await fetch("/api/waiter/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "assign_waiter", ...input }),
    });
    const json = (await res.json()) as {
      success: boolean;
      data: { table: Table; tables: Table[] };
      message?: string;
    };
    if (!res.ok || !json.success) {
      throw new Error(json.message || "Could not assign waiter to table.");
    }

    cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === json.data.table.id || t.tableNumber === json.data.table.tableNumber
          ? { ...t, ...json.data.table }
          : t
      ),
    }));

    return json.data.table;
  },

  async getRequests(params?: {
    role?: StaffRole;
    waiterId?: string;
    table?: string;
  }): Promise<ServiceRequestRecord[]> {
    const qs = new URLSearchParams();
    if (params?.role) qs.set("role", params.role);
    if (params?.waiterId) qs.set("waiterId", params.waiterId);
    if (params?.table) qs.set("table", params.table);

    const res = await fetch(`/api/waiter/requests?${qs.toString()}`, {
      cache: "no-store",
    });
    const json = (await res.json()) as {
      success: boolean;
      data: ServiceRequestRecord[];
    };
    return json.data ?? [];
  },

  async createServiceRequest(input: {
    tableNumber: string;
    diningSessionId?: string;
    requestType: ServiceRequestType;
    requestDescription?: string;
    priority?: ServiceRequestPriority;
    idempotencyKey?: string;
  }): Promise<{ request: ServiceRequestRecord; deduplicated?: boolean }> {
    const res = await fetch("/api/waiter/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...input,
        idempotencyKey:
          input.idempotencyKey ??
          `req_${input.tableNumber}_${input.requestType}_${Math.floor(Date.now() / 5000)}`,
      }),
    });
    const json = (await res.json()) as {
      success: boolean;
      data: ServiceRequestRecord;
      deduplicated?: boolean;
      message?: string;
    };
    if (!res.ok || !json.success) {
      throw new Error(json.message || "Could not send request to waiter.");
    }
    return { request: json.data, deduplicated: json.deduplicated };
  },

  async updateServiceRequest(input: {
    requestId: string;
    action:
      | "accept"
      | "attending"
      | "in_progress"
      | "complete"
      | "cancel"
      | "reassign";
    actorId?: string;
    actorName?: string;
    actorRole?: StaffRole;
    reassignWaiterId?: string;
  }): Promise<ServiceRequestRecord> {
    const res = await fetch(
      `/api/waiter/requests/${encodeURIComponent(input.requestId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }
    );
    const json = (await res.json()) as {
      success: boolean;
      data: ServiceRequestRecord;
      message?: string;
    };
    if (!res.ok || !json.success) {
      throw new Error(json.message || "Failed to update request.");
    }
    return json.data;
  },

  async markNotifications(input: {
    notificationId?: string;
    waiterId?: string;
    markAllRead?: boolean;
    markCompleted?: boolean;
  }): Promise<WaiterNotificationRecord[]> {
    const res = await fetch("/api/waiter/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = (await res.json()) as {
      success: boolean;
      data: WaiterNotificationRecord[];
    };
    return json.data ?? [];
  },

  async submitTableOrder(
    payload: CreateOrderPayload & {
      idempotencyKey?: string;
      createdByRole?: "customer" | "waiter" | "manager" | "owner";
      createdByWaiterId?: string;
      createdByWaiterName?: string;
    }
  ): Promise<{ order: Order; session: DiningSession | null }> {
    const res = await fetch("/api/waiter/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as {
      success: boolean;
      data: { order: Order; session: DiningSession | null };
      message?: string;
    };
    if (!res.ok || !json.success) {
      throw new Error(json.message || "Could not submit order to kitchen.");
    }

    // Reconcile new order and session immediately into local repository
    const { order, session } = json.data;
    cafeRepository.updateSnapshot((prev) => {
      const normalizedOrder: Order = {
        ...order,
        timeline: buildOrderTimeline(order.status, order.createdAt),
      };
      const hasOrder = prev.orders.some((o) => o.id === normalizedOrder.id);
      const nextOrders = hasOrder
        ? prev.orders.map((o) =>
            o.id === normalizedOrder.id ? normalizedOrder : o
          )
        : [normalizedOrder, ...prev.orders];

      const nextSessions = session
        ? prev.diningSessions.some((s) => s.id === session.id)
          ? prev.diningSessions.map((s) => (s.id === session.id ? session : s))
          : [session, ...prev.diningSessions]
        : prev.diningSessions;

      const nextTables = order.tableNumber
        ? prev.tables.map((t) =>
            t.tableNumber.toUpperCase() === order.tableNumber?.toUpperCase()
              ? {
                  ...t,
                  status: "occupied" as const,
                  activeOrderNumber: order.orderNumber,
                }
              : t
          )
        : prev.tables;

      return {
        ...prev,
        orders: nextOrders,
        diningSessions: nextSessions,
        tables: nextTables,
      };
    });

    return json.data;
  },

  async updateOrderOrItems(input: {
    orderId: string;
    action: "mark_item_ready" | "serve_items" | "order_status";
    itemIndices?: number[];
    status?: OrderStatus;
    waiterId?: string;
    waiterName?: string;
  }): Promise<Order> {
    const res = await fetch("/api/waiter/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = (await res.json()) as {
      success: boolean;
      data: Order;
      message?: string;
    };
    if (!res.ok || !json.success) {
      throw new Error(json.message || "Failed to update order items.");
    }

    const updated = json.data;
    cafeRepository.updateSnapshot((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === updated.id
          ? {
              ...updated,
              timeline: buildOrderTimeline(updated.status, updated.createdAt),
            }
          : o
      ),
    }));

    return updated;
  },
};
