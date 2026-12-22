import {
  COUPONS,
  MENU_CATEGORIES,
  MENU_ITEMS,
  OFFERS,
  SEED_ASSISTANCE_REQUESTS,
  SEED_ATTENDANCE,
  SEED_CUSTOMERS,
  SEED_DINING_SESSIONS,
  SEED_EXPENSES,
  SEED_HOMEPAGE_CONTENT,
  SEED_INGREDIENTS,
  SEED_ORDERS,
  SEED_PURCHASE_ORDERS,
  SEED_REFUNDS,
  SEED_RESERVATIONS,
  SEED_REVIEWS,
  SEED_ROLE_PERMISSIONS,
  SEED_SETTINGS,
  SEED_STAFF,
  SEED_STAFF_TASKS,
  SEED_SUPPLIERS,
  TABLES,
} from "@/data";
import {
  AttendanceRecord,
  CafeSettings,
  Coupon,
  CustomerAssistanceRequest,
  CustomerRecord,
  DiningSession,
  ExpenseRecord,
  HomepageContent,
  Ingredient,
  MenuCategory,
  MenuItem,
  Offer,
  Order,
  OrderStatus,
  OrderTimelineStep,
  PaymentAttempt,
  PurchaseOrder,
  RefundRecord,
  Reservation,
  ReviewRecord,
  RolePermissionMatrix,
  StaffMember,
  StaffTask,
  Supplier,
  Table,
} from "@/types";

export const REPO_STORAGE_KEY = "brew_bite_cafe_repo_v2_inr";
export const REPO_EVENT_NAME = "brew-bite-repo-updated";

export interface CafeRepositorySnapshot {
  version: number;
  menuItems: MenuItem[];
  categories: MenuCategory[];
  offers: Offer[];
  coupons: Coupon[];
  orders: Order[];
  diningSessions: DiningSession[];
  payments: PaymentAttempt[];
  tables: Table[];
  reservations: Reservation[];
  ingredients: Ingredient[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  expenses: ExpenseRecord[];
  attendance: AttendanceRecord[];
  refunds: RefundRecord[];
  homepageContent: HomepageContent;
  customers: CustomerRecord[];
  reviews: ReviewRecord[];
  staff: StaffMember[];
  staffTasks: StaffTask[];
  assistanceRequests: CustomerAssistanceRequest[];
  rolePermissions: RolePermissionMatrix;
  settings: CafeSettings;
}

const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  "order_placed",
  "accepted",
  "preparing",
  "ready",
  "served",
];

export function buildOrderTimeline(
  currentStatus: OrderStatus,
  createdAtIso: string
): OrderTimelineStep[] {
  const createdMs = new Date(createdAtIso).getTime();

  if (currentStatus === "cancelled") {
    return [
      {
        status: "order_placed",
        label: "Order Placed",
        description: "Received by the Brew & Bite kitchen.",
        completed: true,
        active: false,
        timestamp: createdAtIso,
      },
      {
        status: "cancelled",
        label: "Order Cancelled",
        description: "This order was cancelled by staff or guest.",
        completed: true,
        active: true,
        timestamp: new Date().toISOString(),
      },
    ];
  }

  const currentIndex = Math.max(0, ORDER_STATUS_SEQUENCE.indexOf(currentStatus));

  const definitions: Array<{
    status: OrderStatus;
    label: string;
    description: string;
    offsetMinutes: number;
  }> = [
    {
      status: "order_placed",
      label: "Order Placed",
      description: "Received by the Brew & Bite kitchen & barista bar.",
      offsetMinutes: 0,
    },
    {
      status: "accepted",
      label: "Accepted",
      description: "Kitchen & bar confirmed your ticket.",
      offsetMinutes: 1,
    },
    {
      status: "preparing",
      label: "Preparing",
      description: "Chefs are stone-baking and hand-crafting your dishes.",
      offsetMinutes: 3,
    },
    {
      status: "ready",
      label: "Ready",
      description: "Plated hot and inspected at the pass.",
      offsetMinutes: 11,
    },
    {
      status: "served",
      label: "Served / Delivered",
      description: "Enjoy every warm bite. Good Food. Good Mood.",
      offsetMinutes: 14,
    },
  ];

  return definitions.map((def, idx) => ({
    status: def.status,
    label: def.label,
    description: def.description,
    completed: idx <= currentIndex,
    active: idx === currentIndex,
    timestamp:
      idx <= currentIndex
        ? new Date(createdMs + def.offsetMinutes * 60_000).toISOString()
        : undefined,
  }));
}

function createInitialSnapshot(): CafeRepositorySnapshot {
  return {
    version: 1,
    menuItems: MENU_ITEMS,
    categories: MENU_CATEGORIES,
    offers: OFFERS,
    coupons: COUPONS,
    orders: SEED_ORDERS.map((o) => ({
      ...o,
      timeline: buildOrderTimeline(o.status, o.createdAt),
    })),
    diningSessions: SEED_DINING_SESSIONS,
    payments: [],
    tables: TABLES,
    reservations: SEED_RESERVATIONS,
    ingredients: SEED_INGREDIENTS,
    suppliers: SEED_SUPPLIERS,
    purchaseOrders: SEED_PURCHASE_ORDERS,
    expenses: SEED_EXPENSES,
    attendance: SEED_ATTENDANCE,
    refunds: SEED_REFUNDS,
    homepageContent: SEED_HOMEPAGE_CONTENT,
    customers: SEED_CUSTOMERS,
    reviews: SEED_REVIEWS,
    staff: SEED_STAFF,
    staffTasks: SEED_STAFF_TASKS,
    assistanceRequests: SEED_ASSISTANCE_REQUESTS,
    rolePermissions: SEED_ROLE_PERMISSIONS,
    settings: SEED_SETTINGS,
  };
}

let memorySnapshot: CafeRepositorySnapshot | null = null;
const listeners = new Set<() => void>();

function readSnapshot(): CafeRepositorySnapshot {
  if (typeof window === "undefined") {
    if (!memorySnapshot) memorySnapshot = createInitialSnapshot();
    return memorySnapshot;
  }

  try {
    const raw = window.localStorage.getItem(REPO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CafeRepositorySnapshot;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.menuItems)) {
        const hydrated: CafeRepositorySnapshot = {
          ...parsed,
          diningSessions: Array.isArray(parsed.diningSessions)
            ? parsed.diningSessions
            : SEED_DINING_SESSIONS,
          payments: Array.isArray(parsed.payments) ? parsed.payments : [],
          staffTasks: Array.isArray(parsed.staffTasks)
            ? parsed.staffTasks
            : SEED_STAFF_TASKS,
          assistanceRequests: Array.isArray(parsed.assistanceRequests)
            ? parsed.assistanceRequests
            : SEED_ASSISTANCE_REQUESTS,
          reservations: Array.isArray(parsed.reservations)
            ? parsed.reservations
            : SEED_RESERVATIONS,
          ingredients: Array.isArray(parsed.ingredients)
            ? parsed.ingredients
            : SEED_INGREDIENTS,
          suppliers: Array.isArray(parsed.suppliers)
            ? parsed.suppliers
            : SEED_SUPPLIERS,
          purchaseOrders: Array.isArray(parsed.purchaseOrders)
            ? parsed.purchaseOrders
            : SEED_PURCHASE_ORDERS,
          expenses: Array.isArray(parsed.expenses)
            ? parsed.expenses
            : SEED_EXPENSES,
          attendance: Array.isArray(parsed.attendance)
            ? parsed.attendance
            : SEED_ATTENDANCE,
          refunds: Array.isArray(parsed.refunds)
            ? parsed.refunds
            : SEED_REFUNDS,
          rolePermissions: parsed.rolePermissions ?? SEED_ROLE_PERMISSIONS,
        };
        memorySnapshot = hydrated;
        return hydrated;
      }
    }
  } catch {
    // Fallback to initial seed snapshot
  }

  const fresh = createInitialSnapshot();
  memorySnapshot = fresh;
  try {
    window.localStorage.setItem(REPO_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore storage quota restrictions
  }
  return fresh;
}

function writeSnapshot(next: CafeRepositorySnapshot): CafeRepositorySnapshot {
  memorySnapshot = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(REPO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota exceeded
    }
    window.dispatchEvent(new CustomEvent(REPO_EVENT_NAME));
  }
  listeners.forEach((cb) => cb());
  return next;
}

/**
 * Shared Menu & Cafe Repository abstraction.
 * Acts as the single source of truth for both Customer Storefront and Owner Admin Panel.
 * Replace internals with HTTP/REST calls when connecting a real backend.
 */
export const cafeRepository = {
  getSnapshot(): CafeRepositorySnapshot {
    return readSnapshot();
  },

  updateSnapshot(
    updater: (prev: CafeRepositorySnapshot) => CafeRepositorySnapshot
  ): CafeRepositorySnapshot {
    const current = readSnapshot();
    const next = updater(current);
    return writeSnapshot(next);
  },

  resetToSeed(): CafeRepositorySnapshot {
    const fresh = createInitialSnapshot();
    return writeSnapshot(fresh);
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    if (typeof window === "undefined") {
      return () => listeners.delete(listener);
    }

    const onCustom = () => listener();
    const onStorage = (e: StorageEvent) => {
      if (e.key === REPO_STORAGE_KEY) {
        memorySnapshot = null;
        listener();
      }
    };

    window.addEventListener(REPO_EVENT_NAME, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener(REPO_EVENT_NAME, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  },
};
