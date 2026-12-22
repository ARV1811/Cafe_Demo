import fs from "node:fs";
import path from "node:path";
import {
  SEED_ASSISTANCE_REQUESTS,
  SEED_DINING_SESSIONS,
  SEED_ORDERS,
  SEED_SETTINGS,
  SEED_STAFF,
  TABLES,
} from "@/data";
import {
  CreateOrderPayload,
  DiningSession,
  Order,
  OrderItemKitchenStatus,
  OrderStatus,
  ServiceRequestPriority,
  ServiceRequestRecord,
  ServiceRequestStatus,
  ServiceRequestType,
  StaffMember,
  StaffRole,
  Table,
  WaiterNotificationRecord,
  WaiterNotificationType,
  WaiterPresence,
  WaiterRealtimeEvent,
} from "@/types";

export interface WaiterBackendState {
  version: number;
  escalationTimeoutSeconds: number;
  tables: Table[];
  staff: StaffMember[];
  orders: Order[];
  diningSessions: DiningSession[];
  serviceRequests: ServiceRequestRecord[];
  notifications: WaiterNotificationRecord[];
  waiterPresence: Record<string, WaiterPresence>;
  updatedAt: string;
}

type EventListener = (event: WaiterRealtimeEvent) => void;

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_FILE = path.join(DATA_DIR, "waiter-rms.json");

function mapOrderStatusToItemStatus(status: OrderStatus): OrderItemKitchenStatus {
  if (status === "served") return "served";
  if (status === "ready") return "ready";
  if (status === "preparing" || status === "accepted") return "preparing";
  return "ordered";
}

function normalizeOrderItems(order: Order): Order {
  const defaultItemStatus = mapOrderStatusToItemStatus(order.status);
  return {
    ...order,
    items: order.items.map((item, idx) => {
      const itemStatus = item.itemStatus ?? defaultItemStatus;
      const readyQuantity =
        item.readyQuantity ??
        (itemStatus === "ready" || itemStatus === "served" ? item.quantity : 0);
      const servedQuantity =
        item.servedQuantity ?? (itemStatus === "served" ? item.quantity : 0);
      return {
        ...item,
        id: item.id ?? `${order.id}_item_${idx}`,
        itemStatus,
        readyQuantity,
        servedQuantity,
      };
    }),
  };
}

function createInitialBackendState(): WaiterBackendState {
  const now = new Date().toISOString();
  const waiters = SEED_STAFF.filter((s) => s.role === "waiter");
  const presence: Record<string, WaiterPresence> = {};
  waiters.forEach((w, idx) => {
    const zones = TABLES.filter(
      (t) => t.assignedWaiterId === w.id || t.assignedWaiterName === w.name
    ).map((t) => t.zone);
    const uniqueZones = Array.from(new Set(zones));
    presence[w.id] = {
      waiterId: w.id,
      waiterName: w.name,
      station:
        uniqueZones.length > 0
          ? uniqueZones.join(" & ")
          : idx === 0
            ? "Indoor Lounge & Window"
            : "Garden Patio",
      isOnline: w.isActive,
      updatedAt: now,
    };
  });

  const seededRequests: ServiceRequestRecord[] = SEED_ASSISTANCE_REQUESTS.map(
    (req, index) => {
      const table = TABLES.find((t) => t.tableNumber === req.tableNumber);
      const mappedType: ServiceRequestType =
        req.requestType === "water_refill"
          ? "need_water"
          : req.requestType === "cutlery_napkins"
            ? "extra_cutlery"
            : req.requestType === "bill_assistance"
              ? "request_bill"
              : "call_waiter";
      const waiter = SEED_STAFF.find(
        (s) =>
          s.id === table?.assignedWaiterId ||
          s.name === (req.assignedWaiterName ?? table?.assignedWaiterName)
      );
      return {
        id: req.id,
        tableId: table?.id,
        tableNumber: req.tableNumber,
        diningSessionId: req.diningSessionId,
        assignedWaiterId: waiter?.id,
        assignedWaiterName: waiter?.name ?? req.assignedWaiterName,
        assignedRole: waiter ? "waiter" : "manager",
        requestType: mappedType,
        requestDescription: req.note || "Guest requested table assistance.",
        status: req.status === "completed" ? "completed" : "assigned",
        priority: index === 0 ? "high" : "normal",
        createdAt: req.createdAt,
        completedAt: req.completedAt,
        timeline: [
          {
            status: "pending",
            label: "Request Sent",
            timestamp: req.createdAt,
          },
          {
            status: "assigned",
            label: waiter
              ? `Assigned to ${waiter.name}`
              : "Assigned to Floor Queue",
            timestamp: req.createdAt,
            actorName: waiter?.name,
          },
        ],
      };
    }
  );

  const seededNotifications: WaiterNotificationRecord[] = seededRequests.map(
    (req) => ({
      id: `wn_${req.id}`,
      userId: req.assignedWaiterId ?? "manager-queue",
      userName: req.assignedWaiterName ?? "Manager Queue",
      targetRole: req.assignedWaiterId ? "waiter" : "manager",
      tableNumber: req.tableNumber,
      serviceRequestId: req.id,
      notificationType: "CustomerServiceRequestCreated",
      title: `Table ${req.tableNumber} • ${formatRequestTypeLabel(req.requestType)}`,
      message: req.requestDescription,
      isRead: false,
      isCompleted: req.status === "completed",
      soundAlert: true,
      createdAt: req.createdAt,
    })
  );

  return {
    version: 1,
    escalationTimeoutSeconds: 90,
    tables: TABLES.map((t) => ({ ...t })),
    staff: SEED_STAFF.map((s) => ({ ...s })),
    orders: SEED_ORDERS.map(normalizeOrderItems),
    diningSessions: SEED_DINING_SESSIONS.map((s) => ({ ...s })),
    serviceRequests: seededRequests,
    notifications: seededNotifications,
    waiterPresence: presence,
    updatedAt: now,
  };
}

export function formatRequestTypeLabel(type: ServiceRequestType): string {
  switch (type) {
    case "call_waiter":
      return "Call Waiter";
    case "take_order":
      return "Take My Order";
    case "request_bill":
      return "Request Bill";
    case "need_water":
      return "Need Water";
    case "extra_cutlery":
      return "Extra Cutlery";
    case "menu_recommendation":
      return "Menu Recommendation";
    case "napkins":
      return "Napkins";
    case "other_request":
    default:
      return "Assistance Request";
  }
}

interface GlobalStoreContainer {
  state: WaiterBackendState | null;
  listeners: Set<EventListener>;
}

const globalForWaiter = globalThis as unknown as {
  __brewBiteWaiterStore?: GlobalStoreContainer;
};

function getContainer(): GlobalStoreContainer {
  if (!globalForWaiter.__brewBiteWaiterStore) {
    globalForWaiter.__brewBiteWaiterStore = {
      state: null,
      listeners: new Set<EventListener>(),
    };
  }
  return globalForWaiter.__brewBiteWaiterStore;
}

function readStateFromDisk(): WaiterBackendState {
  const container = getContainer();
  if (container.state) return container.state;

  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, "utf8");
      const parsed = JSON.parse(raw) as WaiterBackendState;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.tables)) {
        container.state = {
          ...parsed,
          orders: (parsed.orders ?? []).map(normalizeOrderItems),
          serviceRequests: parsed.serviceRequests ?? [],
          notifications: parsed.notifications ?? [],
          waiterPresence: parsed.waiterPresence ?? {},
          escalationTimeoutSeconds: parsed.escalationTimeoutSeconds ?? 90,
        };
        return container.state;
      }
    }
  } catch {
    // Fallback to initial seed state if corrupted or unreadable
  }

  const fresh = createInitialBackendState();
  persistStateToDisk(fresh);
  return fresh;
}

function persistStateToDisk(next: WaiterBackendState): WaiterBackendState {
  const container = getContainer();
  container.state = next;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // Do not crash API responses if filesystem is read-only
  }
  return next;
}

function emitRealtime(event: Omit<WaiterRealtimeEvent, "id" | "timestamp">) {
  const container = getContainer();
  const fullEvent: WaiterRealtimeEvent = {
    ...event,
    id: `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  container.listeners.forEach((listener) => {
    try {
      listener(fullEvent);
    } catch {
      // Ignore individual closed stream listener errors
    }
  });
}

function buildNotification(params: {
  userId: string;
  userName?: string;
  targetRole: StaffRole | "all";
  tableNumber?: string;
  serviceRequestId?: string;
  orderId?: string;
  notificationType: WaiterNotificationType;
  title: string;
  message: string;
  soundAlert?: boolean;
}): WaiterNotificationRecord {
  return {
    id: `wn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    userId: params.userId,
    userName: params.userName,
    targetRole: params.targetRole,
    tableNumber: params.tableNumber,
    serviceRequestId: params.serviceRequestId,
    orderId: params.orderId,
    notificationType: params.notificationType,
    title: params.title,
    message: params.message,
    isRead: false,
    isCompleted: false,
    soundAlert: params.soundAlert ?? true,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Escalate stale unaccepted requests automatically if assigned waiter is offline or unresponsive.
 */
function checkAndRunEscalations(state: WaiterBackendState): WaiterBackendState {
  const nowMs = Date.now();
  const thresholdMs = (state.escalationTimeoutSeconds || 90) * 1000;
  let changed = false;
  const addedNotifications: WaiterNotificationRecord[] = [];
  const eventsToEmit: Array<Omit<WaiterRealtimeEvent, "id" | "timestamp">> = [];

  const nextRequests = state.serviceRequests.map((req) => {
    if (req.status !== "pending" && req.status !== "assigned") return req;

    const ageMs = nowMs - new Date(req.createdAt).getTime();
    const presence = req.assignedWaiterId
      ? state.waiterPresence[req.assignedWaiterId]
      : undefined;
    const isWaiterOffline = Boolean(req.assignedWaiterId && presence && !presence.isOnline);
    const shouldEscalate =
      ageMs >= thresholdMs || (!req.assignedWaiterId && ageMs >= 15_000) || isWaiterOffline;

    if (!shouldEscalate) return req;

    changed = true;
    const nowIso = new Date().toISOString();
    const reason = !req.assignedWaiterId
      ? "No waiter assigned to table — routed to manager floor queue."
      : isWaiterOffline
        ? `${req.assignedWaiterName || "Assigned waiter"} is currently offline.`
        : `Unaccepted after ${Math.round(ageMs / 1000)}s — escalated to manager.`;

    const notif = buildNotification({
      userId: "manager-queue",
      userName: "Floor Manager",
      targetRole: "manager",
      tableNumber: req.tableNumber,
      serviceRequestId: req.id,
      notificationType: "CustomerServiceRequestEscalated",
      title: `Escalation • Table ${req.tableNumber}`,
      message: `${formatRequestTypeLabel(req.requestType)}: ${reason}`,
      soundAlert: true,
    });
    addedNotifications.push(notif);
    eventsToEmit.push({
      event: "WaiterNotificationReceived",
      tableNumber: req.tableNumber,
      targetRole: "manager",
      payload: { notification: notif },
    });

    return {
      ...req,
      status: "escalated" as ServiceRequestStatus,
      assignedRole: "manager" as const,
      priority: "urgent" as ServiceRequestPriority,
      escalatedAt: nowIso,
      escalationReason: reason,
      timeline: [
        ...req.timeline,
        {
          status: "escalated" as ServiceRequestStatus,
          label: "Escalated to Manager Queue",
          timestamp: nowIso,
          actorName: "Service Router",
        },
      ],
    };
  });

  if (!changed) return state;

  const updated = persistStateToDisk({
    ...state,
    serviceRequests: nextRequests,
    notifications: [...addedNotifications, ...state.notifications].slice(0, 150),
    updatedAt: new Date().toISOString(),
  });

  eventsToEmit.forEach((evt) => emitRealtime(evt));
  return updated;
}

export class WaiterApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const waiterBackendStore = {
  subscribe(listener: EventListener): () => void {
    const container = getContainer();
    container.listeners.add(listener);
    return () => {
      container.listeners.delete(listener);
    };
  },

  getState(): WaiterBackendState {
    const state = readStateFromDisk();
    return checkAndRunEscalations(state);
  },

  setWaiterPresence(input: {
    waiterId: string;
    isOnline: boolean;
    station?: string;
  }): WaiterBackendState {
    const state = this.getState();
    const waiter = state.staff.find((s) => s.id === input.waiterId);
    const prev = state.waiterPresence[input.waiterId];
    const now = new Date().toISOString();

    const nextPresence: WaiterPresence = {
      waiterId: input.waiterId,
      waiterName: waiter?.name ?? prev?.waiterName ?? "Staff Member",
      station: input.station ?? prev?.station ?? "Main Dining Floor",
      isOnline: input.isOnline,
      updatedAt: now,
    };

    const next = persistStateToDisk({
      ...state,
      waiterPresence: {
        ...state.waiterPresence,
        [input.waiterId]: nextPresence,
      },
      updatedAt: now,
    });

    emitRealtime({
      event: "WaiterPresenceUpdated",
      assignedWaiterId: input.waiterId,
      targetRole: "all",
      payload: { presence: nextPresence },
    });

    return next;
  },

  assignWaiterToTable(input: {
    tableNumberOrId: string;
    waiterId?: string;
    waiterName?: string;
  }): { state: WaiterBackendState; table: Table } {
    const state = this.getState();
    const key = input.tableNumberOrId.trim().toUpperCase();
    const waiter = input.waiterId
      ? state.staff.find((s) => s.id === input.waiterId)
      : input.waiterName
        ? state.staff.find(
            (s) => s.name.toLowerCase() === input.waiterName?.toLowerCase()
          )
        : undefined;

    let updatedTable: Table | null = null;
    const now = new Date().toISOString();
    const nextTables = state.tables.map((t) => {
      if (t.tableNumber.toUpperCase() !== key && t.id.toUpperCase() !== key) {
        return t;
      }
      updatedTable = {
        ...t,
        assignedWaiterId: waiter?.id ?? input.waiterId ?? undefined,
        assignedWaiterName: waiter?.name ?? input.waiterName ?? undefined,
      };
      return updatedTable;
    });

    if (!updatedTable) {
      throw new WaiterApiError(404, "TABLE_NOT_FOUND", `Table "${key}" not found.`);
    }

    const tableObj = updatedTable as Table;
    const addedNotifications: WaiterNotificationRecord[] = [];
    if (tableObj.assignedWaiterId) {
      addedNotifications.push(
        buildNotification({
          userId: tableObj.assignedWaiterId,
          userName: tableObj.assignedWaiterName,
          targetRole: "waiter",
          tableNumber: tableObj.tableNumber,
          notificationType: "TableAssignmentUpdated",
          title: `Table ${tableObj.tableNumber} Assigned to You`,
          message: `You are now responsible for Table ${tableObj.tableNumber} (${tableObj.zone}).`,
          soundAlert: false,
        })
      );
    }

    const nextState = persistStateToDisk({
      ...state,
      tables: nextTables,
      notifications: [...addedNotifications, ...state.notifications].slice(0, 150),
      updatedAt: now,
    });

    emitRealtime({
      event: "TableAssignmentUpdated",
      tableNumber: tableObj.tableNumber,
      assignedWaiterId: tableObj.assignedWaiterId,
      targetRole: "all",
      payload: { table: tableObj },
    });

    return { state: nextState, table: tableObj };
  },

  createServiceRequest(input: {
    tableNumber: string;
    diningSessionId?: string;
    requestType: ServiceRequestType;
    requestDescription?: string;
    priority?: ServiceRequestPriority;
    idempotencyKey?: string;
  }): { request: ServiceRequestRecord; deduplicated: boolean } {
    const state = this.getState();
    const cleanTable = input.tableNumber.trim().toUpperCase();
    if (!cleanTable) {
      throw new WaiterApiError(400, "TABLE_REQUIRED", "Table number is required.");
    }

    // Idempotency replay protection
    if (input.idempotencyKey) {
      const existingIdem = state.serviceRequests.find(
        (r) => r.idempotencyKey === input.idempotencyKey
      );
      if (existingIdem) {
        return { request: existingIdem, deduplicated: true };
      }
    }

    // Deduplicate rapid identical active requests within 25s
    const nowMs = Date.now();
    const activeDuplicate = state.serviceRequests.find(
      (r) =>
        r.tableNumber.toUpperCase() === cleanTable &&
        r.requestType === input.requestType &&
        !["completed", "cancelled"].includes(r.status) &&
        nowMs - new Date(r.createdAt).getTime() < 25_000
    );
    if (activeDuplicate) {
      return { request: activeDuplicate, deduplicated: true };
    }

    const table = state.tables.find(
      (t) => t.tableNumber.toUpperCase() === cleanTable
    );
    const activeSession = state.diningSessions.find(
      (s) =>
        (input.diningSessionId && s.id === input.diningSessionId) ||
        (s.tableNumber.toUpperCase() === cleanTable &&
          (s.status === "active" || s.status === "bill_requested"))
    );

    const assignedWaiter = table?.assignedWaiterId
      ? state.staff.find((s) => s.id === table.assignedWaiterId && s.isActive)
      : table?.assignedWaiterName
        ? state.staff.find(
            (s) => s.name === table.assignedWaiterName && s.isActive
          )
        : undefined;

    const presence = assignedWaiter
      ? state.waiterPresence[assignedWaiter.id]
      : undefined;
    const isWaiterOnline = assignedWaiter
      ? presence
        ? presence.isOnline
        : true
      : false;

    const nowIso = new Date().toISOString();
    const needsFallbackToManager = !assignedWaiter || !isWaiterOnline;

    const priority: ServiceRequestPriority =
      input.priority ??
      (input.requestType === "request_bill" || needsFallbackToManager
        ? "high"
        : "normal");

    const label = formatRequestTypeLabel(input.requestType);
    const description =
      input.requestDescription?.trim() ||
      (input.requestType === "take_order"
        ? "Guest is ready to place an order with a waiter."
        : input.requestType === "request_bill"
          ? "Guest requested consolidated table bill."
          : `${label} requested at Table ${cleanTable}.`);

    const timeline = [
      {
        status: "pending" as ServiceRequestStatus,
        label:
          input.requestType === "request_bill"
            ? "Bill Request Sent"
            : "Request Sent",
        timestamp: nowIso,
      },
      ...(assignedWaiter && isWaiterOnline
        ? [
            {
              status: "assigned" as ServiceRequestStatus,
              label:
                input.requestType === "take_order"
                  ? `Waiter Assigned (${assignedWaiter.name})`
                  : `Routed to ${assignedWaiter.name}`,
              timestamp: nowIso,
              actorName: assignedWaiter.name,
            },
          ]
        : [
            {
              status: "escalated" as ServiceRequestStatus,
              label: assignedWaiter
                ? `${assignedWaiter.name} offline — sent to Manager Queue`
                : "No waiter assigned — sent to Manager Queue",
              timestamp: nowIso,
              actorName: "Service Router",
            },
          ]),
    ];

    const record: ServiceRequestRecord = {
      id: `sr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      tableId: table?.id,
      tableNumber: cleanTable,
      diningSessionId: activeSession?.id ?? input.diningSessionId,
      assignedWaiterId: assignedWaiter?.id,
      assignedWaiterName: assignedWaiter?.name,
      assignedRole: needsFallbackToManager ? "manager" : "waiter",
      requestType: input.requestType,
      requestDescription: description,
      status: needsFallbackToManager
        ? "escalated"
        : assignedWaiter
          ? "assigned"
          : "pending",
      priority,
      idempotencyKey: input.idempotencyKey,
      escalationReason: needsFallbackToManager
        ? assignedWaiter
          ? `${assignedWaiter.name} is offline`
          : `No waiter assigned to Table ${cleanTable}`
        : undefined,
      escalatedAt: needsFallbackToManager ? nowIso : undefined,
      createdAt: nowIso,
      timeline,
    };

    // Build targeted notification (NEVER broadcast blindly to all waiters!)
    const targetUserId =
      assignedWaiter && isWaiterOnline ? assignedWaiter.id : "manager-queue";
    const targetName =
      assignedWaiter && isWaiterOnline ? assignedWaiter.name : "Floor Manager";
    const targetRole: StaffRole =
      assignedWaiter && isWaiterOnline ? "waiter" : "manager";

    const notif = buildNotification({
      userId: targetUserId,
      userName: targetName,
      targetRole,
      tableNumber: cleanTable,
      serviceRequestId: record.id,
      notificationType:
        input.requestType === "request_bill"
          ? "BillRequested"
          : "CustomerServiceRequestCreated",
      title: `Table ${cleanTable} • ${label}`,
      message: description,
      soundAlert: true,
    });

    // If request_bill, also mark active session as bill_requested without clearing active kitchen warnings
    const nextSessions =
      input.requestType === "request_bill" && activeSession
        ? state.diningSessions.map((s) =>
            s.id === activeSession.id
              ? { ...s, status: "bill_requested" as const, updatedAt: nowIso }
              : s
          )
        : state.diningSessions;

    persistStateToDisk({
      ...state,
      diningSessions: nextSessions,
      serviceRequests: [record, ...state.serviceRequests].slice(0, 200),
      notifications: [notif, ...state.notifications].slice(0, 150),
      updatedAt: nowIso,
    });

    emitRealtime({
      event:
        input.requestType === "request_bill"
          ? "BillRequested"
          : "CustomerServiceRequestCreated",
      tableNumber: cleanTable,
      assignedWaiterId: assignedWaiter?.id,
      targetRole,
      payload: { request: record, notification: notif },
    });

    emitRealtime({
      event: "WaiterNotificationReceived",
      tableNumber: cleanTable,
      assignedWaiterId: assignedWaiter?.id,
      targetRole,
      payload: { notification: notif },
    });

    return { request: record, deduplicated: false };
  },

  updateServiceRequest(input: {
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
  }): ServiceRequestRecord {
    const state = this.getState();
    const existing = state.serviceRequests.find((r) => r.id === input.requestId);
    if (!existing) {
      throw new WaiterApiError(
        404,
        "REQUEST_NOT_FOUND",
        `Service request "${input.requestId}" not found.`
      );
    }

    const nowIso = new Date().toISOString();
    const actorName = input.actorName || "Waiter";

    // Prevent two waiters from accepting the same request
    if (input.action === "accept") {
      if (
        existing.acceptedByWaiterId &&
        existing.acceptedByWaiterId !== input.actorId &&
        ["accepted", "attending", "in_progress", "completed"].includes(
          existing.status
        )
      ) {
        throw new WaiterApiError(
          409,
          "ALREADY_ACCEPTED",
          `Already accepted by ${existing.acceptedByWaiterName || "another waiter"}.`
        );
      }
      if (existing.status === "completed" || existing.status === "cancelled") {
        throw new WaiterApiError(
          409,
          "REQUEST_CLOSED",
          `Request is already ${existing.status}.`
        );
      }
    }

    if (
      input.action === "cancel" &&
      input.actorRole &&
      input.actorRole !== "owner" &&
      input.actorRole !== "manager"
    ) {
      throw new WaiterApiError(
        403,
        "FORBIDDEN",
        "Only managers or owners can cancel service requests."
      );
    }

    let nextRequest = existing;

    if (input.action === "accept") {
      nextRequest = {
        ...existing,
        status: "accepted",
        acceptedByWaiterId: input.actorId ?? existing.assignedWaiterId,
        acceptedByWaiterName: actorName,
        assignedWaiterId: input.actorId ?? existing.assignedWaiterId,
        assignedWaiterName: actorName,
        assignedRole: "waiter",
        acceptedAt: nowIso,
        timeline: [
          ...existing.timeline,
          {
            status: "accepted",
            label:
              existing.requestType === "take_order"
                ? `Waiter Arriving (${actorName})`
                : existing.requestType === "request_bill"
                  ? "Being Prepared"
                  : `Waiter Accepted (${actorName})`,
            timestamp: nowIso,
            actorName,
          },
        ],
      };
    } else if (
      input.action === "attending" ||
      input.action === "in_progress"
    ) {
      const targetStatus: ServiceRequestStatus =
        input.action === "attending" ? "attending" : "in_progress";
      nextRequest = {
        ...existing,
        status: targetStatus,
        acceptedByWaiterId: existing.acceptedByWaiterId ?? input.actorId,
        acceptedByWaiterName: existing.acceptedByWaiterName ?? actorName,
        acceptedAt: existing.acceptedAt ?? nowIso,
        attendingAt: nowIso,
        timeline: [
          ...existing.timeline,
          {
            status: targetStatus,
            label:
              existing.requestType === "take_order"
                ? "Order Being Taken"
                : existing.requestType === "request_bill"
                  ? "Bill Ready"
                  : "Waiter Attending",
            timestamp: nowIso,
            actorName,
          },
        ],
      };
    } else if (input.action === "complete") {
      nextRequest = {
        ...existing,
        status: "completed",
        acceptedByWaiterId: existing.acceptedByWaiterId ?? input.actorId,
        acceptedByWaiterName: existing.acceptedByWaiterName ?? actorName,
        completedAt: nowIso,
        timeline: [
          ...existing.timeline,
          {
            status: "completed",
            label:
              existing.requestType === "request_bill"
                ? "Bill Ready"
                : "Completed",
            timestamp: nowIso,
            actorName,
          },
        ],
      };
    } else if (input.action === "cancel") {
      nextRequest = {
        ...existing,
        status: "cancelled",
        cancelledAt: nowIso,
        timeline: [
          ...existing.timeline,
          {
            status: "cancelled",
            label: "Cancelled",
            timestamp: nowIso,
            actorName,
          },
        ],
      };
    } else if (input.action === "reassign") {
      const targetWaiter = state.staff.find(
        (s) => s.id === input.reassignWaiterId
      );
      if (!targetWaiter) {
        throw new WaiterApiError(
          404,
          "WAITER_NOT_FOUND",
          "Selected waiter was not found."
        );
      }
      nextRequest = {
        ...existing,
        assignedWaiterId: targetWaiter.id,
        assignedWaiterName: targetWaiter.name,
        assignedRole: "waiter",
        status: "assigned",
        timeline: [
          ...existing.timeline,
          {
            status: "assigned",
            label: `Reassigned to ${targetWaiter.name}`,
            timestamp: nowIso,
            actorName,
          },
        ],
      };
    }

    const addedNotifications: WaiterNotificationRecord[] = [];
    if (input.action === "reassign" && nextRequest.assignedWaiterId) {
      addedNotifications.push(
        buildNotification({
          userId: nextRequest.assignedWaiterId,
          userName: nextRequest.assignedWaiterName,
          targetRole: "waiter",
          tableNumber: nextRequest.tableNumber,
          serviceRequestId: nextRequest.id,
          notificationType: "CustomerServiceRequestAssigned",
          title: `Table ${nextRequest.tableNumber} Reassigned to You`,
          message: nextRequest.requestDescription,
          soundAlert: true,
        })
      );
    }

    // Mark notifications related to this request as read/completed when completed
    const nextNotifications = state.notifications.map((n) => {
      if (n.serviceRequestId !== nextRequest.id) return n;
      if (input.action === "complete" || input.action === "cancel") {
        return {
          ...n,
          isRead: true,
          isCompleted: true,
          readAt: n.readAt ?? nowIso,
        };
      }
      if (input.action === "accept") {
        return { ...n, isRead: true, readAt: n.readAt ?? nowIso };
      }
      return n;
    });

    persistStateToDisk({
      ...state,
      serviceRequests: state.serviceRequests.map((r) =>
        r.id === nextRequest.id ? nextRequest : r
      ),
      notifications: [...addedNotifications, ...nextNotifications].slice(0, 150),
      updatedAt: nowIso,
    });

    emitRealtime({
      event:
        input.action === "accept"
          ? "CustomerServiceRequestAccepted"
          : input.action === "complete"
            ? "CustomerServiceRequestCompleted"
            : "CustomerServiceRequestAssigned",
      tableNumber: nextRequest.tableNumber,
      assignedWaiterId: nextRequest.assignedWaiterId,
      targetRole: "all",
      payload: { request: nextRequest },
    });

    return nextRequest;
  },

  markNotifications(input: {
    notificationId?: string;
    waiterId?: string;
    markAllRead?: boolean;
    markCompleted?: boolean;
  }): WaiterNotificationRecord[] {
    const state = this.getState();
    const nowIso = new Date().toISOString();
    const next = state.notifications.map((n) => {
      if (input.markAllRead) {
        if (!input.waiterId || n.userId === input.waiterId || n.userId === "manager-queue") {
          return { ...n, isRead: true, readAt: n.readAt ?? nowIso };
        }
        return n;
      }
      if (n.id === input.notificationId) {
        return {
          ...n,
          isRead: true,
          isCompleted: input.markCompleted ?? n.isCompleted,
          readAt: n.readAt ?? nowIso,
        };
      }
      return n;
    });

    persistStateToDisk({
      ...state,
      notifications: next,
      updatedAt: nowIso,
    });

    return next;
  },

  createTableOrder(
    payload: CreateOrderPayload & {
      idempotencyKey?: string;
      createdByRole?: "customer" | "waiter" | "manager" | "owner";
      createdByWaiterId?: string;
      createdByWaiterName?: string;
    }
  ): { order: Order; session: DiningSession | null; deduplicated: boolean } {
    const state = this.getState();

    if (payload.idempotencyKey) {
      const existing = state.orders.find(
        (o) => o.idempotencyKey === payload.idempotencyKey
      );
      if (existing) {
        const sess =
          state.diningSessions.find((s) => s.id === existing.diningSessionId) ??
          null;
        return { order: existing, session: sess, deduplicated: true };
      }
    }

    if (!payload.items || payload.items.length === 0) {
      throw new WaiterApiError(400, "EMPTY_ORDER", "Cannot submit an empty order.");
    }

    const nowIso = new Date().toISOString();
    const cleanTable = payload.tableNumber?.trim().toUpperCase();
    const table = cleanTable
      ? state.tables.find((t) => t.tableNumber.toUpperCase() === cleanTable)
      : undefined;

    let session = cleanTable
      ? state.diningSessions.find(
          (s) =>
            (payload.diningSessionId && s.id === payload.diningSessionId) ||
            (s.tableNumber.toUpperCase() === cleanTable &&
              (s.status === "active" || s.status === "bill_requested"))
        )
      : undefined;

    // Create a session ONLY when none exists for this dine-in table
    if (!session && cleanTable) {
      const seqSuffix = Math.floor(100 + Math.random() * 900);
      session = {
        id: `sess_${cleanTable}_${Date.now().toString(36)}`,
        sessionCode: `${cleanTable}-${seqSuffix}`,
        tableId: table?.id ?? `custom-${cleanTable.toLowerCase()}`,
        tableNumber: cleanTable,
        status: "active",
        orderIds: [],
        guestName: payload.customer.name || `Table ${cleanTable} Guest`,
        guestPhone: payload.customer.phone,
        createdAt: nowIso,
        updatedAt: nowIso,
        expiresAt: new Date(Date.now() + 4 * 3_600_000).toISOString(),
      };
    }

    const orderId = `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 4)}`;
    const orderNumber = `BB-${Math.floor(1000 + Math.random() * 9000)}`;

    const order: Order = normalizeOrderItems({
      id: orderId,
      orderNumber,
      status: SEED_SETTINGS.autoAcceptQrOrders ? "accepted" : "order_placed",
      diningMode: payload.diningMode ?? "dine_in",
      tableNumber: cleanTable,
      diningSessionId: session?.id,
      customer: payload.customer,
      paymentMethod: payload.paymentMethod ?? "upi",
      paymentStatus: "pending_cash",
      priority: "normal",
      assignedWaiterId:
        payload.createdByWaiterId ?? table?.assignedWaiterId,
      assignedWaiterName:
        payload.createdByWaiterName ?? table?.assignedWaiterName,
      createdByRole: payload.createdByRole ?? "customer",
      createdByWaiterId: payload.createdByWaiterId,
      createdByWaiterName: payload.createdByWaiterName,
      idempotencyKey: payload.idempotencyKey,
      couponCode: payload.couponCode,
      orderInstructions: payload.orderInstructions,
      items: payload.items.map((item, idx) => ({
        ...item,
        id: item.id ?? `${orderId}_item_${idx}`,
        itemStatus: "ordered",
        readyQuantity: 0,
        servedQuantity: 0,
      })),
      subtotal: payload.subtotal,
      discountAmount: payload.discountAmount,
      taxAmount: payload.taxAmount,
      deliveryFee: payload.deliveryFee,
      totalAmount: payload.totalAmount,
      estimatedPrepMinutes: payload.diningMode === "delivery" ? 28 : 14,
      createdAt: nowIso,
      updatedAt: nowIso,
      timeline: [],
    });

    const updatedSession: DiningSession | null = session
      ? {
          ...session,
          orderIds: [...session.orderIds, order.id],
          updatedAt: nowIso,
        }
      : null;

    const nextSessions = updatedSession
      ? state.diningSessions.some((s) => s.id === updatedSession.id)
        ? state.diningSessions.map((s) =>
            s.id === updatedSession.id ? updatedSession : s
          )
        : [updatedSession, ...state.diningSessions]
      : state.diningSessions;

    const nextTables = cleanTable
      ? state.tables.map((t) =>
          t.tableNumber.toUpperCase() === cleanTable
            ? { ...t, status: "occupied" as const, activeOrderNumber: order.orderNumber }
            : t
        )
      : state.tables;

    const addedNotifications: WaiterNotificationRecord[] = [];
    if (order.createdByRole === "waiter" && order.assignedWaiterId) {
      addedNotifications.push(
        buildNotification({
          userId: order.assignedWaiterId,
          userName: order.assignedWaiterName,
          targetRole: "kitchen" as unknown as StaffRole,
          tableNumber: cleanTable,
          orderId: order.id,
          notificationType: "WaiterOrderCreated",
          title: `Table ${cleanTable} • Ticket #${order.orderNumber}`,
          message: `Waiter ${order.createdByWaiterName || order.assignedWaiterName || ""} sent ${order.items.length} item(s) to Kitchen.`,
          soundAlert: false,
        })
      );
    }

    persistStateToDisk({
      ...state,
      orders: [order, ...state.orders],
      diningSessions: nextSessions,
      tables: nextTables,
      notifications: [...addedNotifications, ...state.notifications].slice(0, 150),
      updatedAt: nowIso,
    });

    emitRealtime({
      event: "WaiterOrderCreated",
      tableNumber: cleanTable,
      assignedWaiterId: order.assignedWaiterId,
      targetRole: "all",
      payload: { order, session: updatedSession },
    });

    if (updatedSession) {
      emitRealtime({
        event: "TableSessionUpdated",
        tableNumber: cleanTable,
        targetRole: "all",
        payload: { session: updatedSession },
      });
    }

    return { order, session: updatedSession, deduplicated: false };
  },

  updateOrderOrItems(input: {
    orderId: string;
    action: "mark_item_ready" | "serve_items" | "order_status";
    itemIndices?: number[];
    status?: OrderStatus;
    waiterId?: string;
    waiterName?: string;
  }): Order {
    const state = this.getState();
    const existing = state.orders.find(
      (o) => o.id === input.orderId || o.orderNumber === input.orderId
    );
    if (!existing) {
      throw new WaiterApiError(
        404,
        "ORDER_NOT_FOUND",
        `Order "${input.orderId}" not found.`
      );
    }

    const nowIso = new Date().toISOString();
    let updatedOrder = normalizeOrderItems(existing);
    const addedNotifications: WaiterNotificationRecord[] = [];
    let emitEventName: WaiterRealtimeEvent["event"] = "KitchenOrderUpdated";

    if (input.action === "mark_item_ready") {
      const targetIndices = new Set(
        input.itemIndices && input.itemIndices.length > 0
          ? input.itemIndices
          : updatedOrder.items.map((_, i) => i)
      );

      const newlyReadyNames: string[] = [];
      const nextItems = updatedOrder.items.map((item, idx) => {
        if (!targetIndices.has(idx)) return item;
        if (item.itemStatus === "served") return item;
        newlyReadyNames.push(`${item.quantity}× ${item.name}`);
        return {
          ...item,
          itemStatus: "ready" as OrderItemKitchenStatus,
          readyQuantity: item.quantity,
          readyAt: item.readyAt ?? nowIso,
        };
      });

      const allReadyOrServed = nextItems.every(
        (it) => it.itemStatus === "ready" || it.itemStatus === "served"
      );

      updatedOrder = {
        ...updatedOrder,
        items: nextItems,
        status: allReadyOrServed
          ? "ready"
          : updatedOrder.status === "order_placed"
            ? "preparing"
            : updatedOrder.status,
        readyAt: allReadyOrServed ? updatedOrder.readyAt ?? nowIso : updatedOrder.readyAt,
        updatedAt: nowIso,
      };

      emitEventName = "KitchenItemReady";
      if (newlyReadyNames.length > 0) {
        const table = updatedOrder.tableNumber
          ? state.tables.find(
              (t) => t.tableNumber.toUpperCase() === updatedOrder.tableNumber?.toUpperCase()
            )
          : undefined;
        const targetWaiterId =
          table?.assignedWaiterId ?? updatedOrder.assignedWaiterId ?? "manager-queue";
        const targetWaiterName =
          table?.assignedWaiterName ?? updatedOrder.assignedWaiterName ?? "Floor Manager";
        const targetPresence = state.waiterPresence[targetWaiterId];
        const targetOffline = Boolean(
          targetWaiterId !== "manager-queue" &&
            targetPresence &&
            !targetPresence.isOnline
        );

        const notif = buildNotification({
          userId: targetOffline ? "manager-queue" : targetWaiterId,
          userName: targetOffline ? "Floor Manager" : targetWaiterName,
          targetRole: targetOffline || targetWaiterId === "manager-queue" ? "manager" : "waiter",
          tableNumber: updatedOrder.tableNumber,
          orderId: updatedOrder.id,
          notificationType: "KitchenItemReady",
          title: `Ready to Serve • ${
            updatedOrder.tableNumber
              ? `Table ${updatedOrder.tableNumber}`
              : `#${updatedOrder.orderNumber}`
          }`,
          message: `${newlyReadyNames.join(", ")} ready for table delivery.`,
          soundAlert: true,
        });
        addedNotifications.push(notif);
      }
    } else if (input.action === "serve_items") {
      const targetIndices = new Set(
        input.itemIndices && input.itemIndices.length > 0
          ? input.itemIndices
          : updatedOrder.items
              .map((it, idx) => (it.itemStatus === "ready" ? idx : -1))
              .filter((idx) => idx >= 0)
      );

      const nextItems = updatedOrder.items.map((item, idx) => {
        if (!targetIndices.has(idx)) return item;
        return {
          ...item,
          itemStatus: "served" as OrderItemKitchenStatus,
          readyQuantity: item.quantity,
          servedQuantity: item.quantity,
          servedAt: nowIso,
        };
      });

      const allServed = nextItems.every((it) => it.itemStatus === "served");
      const anyReadyLeft = nextItems.some((it) => it.itemStatus === "ready");

      updatedOrder = {
        ...updatedOrder,
        items: nextItems,
        status: allServed
          ? "served"
          : anyReadyLeft
            ? "ready"
            : updatedOrder.status,
        servedByName: input.waiterName ?? updatedOrder.servedByName,
        servedAt: allServed ? nowIso : updatedOrder.servedAt,
        updatedAt: nowIso,
      };
    } else if (input.action === "order_status" && input.status) {
      const nextStatus = input.status;
      const itemStatus = mapOrderStatusToItemStatus(nextStatus);
      updatedOrder = {
        ...updatedOrder,
        status: nextStatus,
        items: updatedOrder.items.map((it) => ({
          ...it,
          itemStatus:
            it.itemStatus === "served" && nextStatus !== "served"
              ? "served"
              : itemStatus,
          readyQuantity:
            itemStatus === "ready" || itemStatus === "served"
              ? it.quantity
              : it.readyQuantity,
          servedQuantity: itemStatus === "served" ? it.quantity : it.servedQuantity,
        })),
        updatedAt: nowIso,
      };
      if (nextStatus === "ready") {
        emitEventName = "KitchenItemReady";
      }
    }

    persistStateToDisk({
      ...state,
      orders: state.orders.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)),
      notifications: [...addedNotifications, ...state.notifications].slice(0, 150),
      updatedAt: nowIso,
    });

    emitRealtime({
      event: emitEventName,
      tableNumber: updatedOrder.tableNumber,
      assignedWaiterId: updatedOrder.assignedWaiterId,
      targetRole: "all",
      payload: {
        order: updatedOrder,
        notification: addedNotifications[0],
      },
    });

    return updatedOrder;
  },
};
