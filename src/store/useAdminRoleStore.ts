"use client";

import { create } from "zustand";
import { StaffRole } from "@/types";

export type AdminNavGroup =
  | "Overview"
  | "Restaurant Operations"
  | "Menu Setup"
  | "Inventory"
  | "Customers"
  | "Staff"
  | "Finance"
  | "Business Insights"
  | "Settings";

export interface AdminNavItemConfig {
  label: string;
  href: string;
  group: AdminNavGroup;
  iconKey:
    | "dashboard"
    | "bell"
    | "myTables"
    | "takeOrder"
    | "readyServe"
    | "history"
    | "menu"
    | "categories"
    | "orders"
    | "kitchen"
    | "tasks"
    | "tables"
    | "reservations"
    | "offers"
    | "homepage"
    | "customers"
    | "reviews"
    | "loyalty"
    | "analytics"
    | "staff"
    | "attendance"
    | "permissions"
    | "ingredients"
    | "stock"
    | "suppliers"
    | "po"
    | "payments"
    | "expenses"
    | "invoices"
    | "settings"
    | "tax";
}

const OWNER_NAV: AdminNavItemConfig[] = [
  { group: "Overview", label: "Dashboard", href: "/admin", iconKey: "dashboard" },

  { group: "Restaurant Operations", label: "Orders", href: "/admin/orders", iconKey: "orders" },
  { group: "Restaurant Operations", label: "Kitchen Kanban Board", href: "/admin/kitchen", iconKey: "kitchen" },
  { group: "Restaurant Operations", label: "Table Management", href: "/admin/tables", iconKey: "tables" },
  { group: "Restaurant Operations", label: "Reservations", href: "/admin/reservations", iconKey: "reservations" },
  { group: "Restaurant Operations", label: "Waiter Notifications", href: "/admin/waiter/notifications", iconKey: "bell" },
  { group: "Restaurant Operations", label: "Waiter POS (Take Order)", href: "/admin/waiter/pos", iconKey: "takeOrder" },
  { group: "Restaurant Operations", label: "Ready to Serve", href: "/admin/waiter/ready", iconKey: "readyServe" },

  { group: "Menu Setup", label: "Menu Management", href: "/admin/menu", iconKey: "menu" },
  { group: "Menu Setup", label: "Categories", href: "/admin/categories", iconKey: "categories" },
  { group: "Menu Setup", label: "Offers & Coupons", href: "/admin/offers", iconKey: "offers" },

  { group: "Inventory", label: "Ingredients", href: "/admin/inventory?tab=ingredients", iconKey: "ingredients" },
  { group: "Inventory", label: "Stock Management", href: "/admin/inventory?tab=stock", iconKey: "stock" },
  { group: "Inventory", label: "Suppliers", href: "/admin/inventory?tab=suppliers", iconKey: "suppliers" },
  { group: "Inventory", label: "Purchase Orders", href: "/admin/inventory?tab=po", iconKey: "po" },

  { group: "Customers", label: "Customer Management", href: "/admin/customers", iconKey: "customers" },
  { group: "Customers", label: "Reviews", href: "/admin/reviews", iconKey: "reviews" },
  { group: "Customers", label: "Loyalty & Rewards", href: "/admin/loyalty", iconKey: "loyalty" },

  { group: "Staff", label: "Staff Management", href: "/admin/staff", iconKey: "staff" },
  { group: "Staff", label: "Staff Tasks", href: "/admin/tasks", iconKey: "tasks" },
  { group: "Staff", label: "Attendance", href: "/admin/attendance", iconKey: "attendance" },
  { group: "Staff", label: "Permissions", href: "/admin/staff?tab=permissions", iconKey: "permissions" },

  { group: "Finance", label: "Payments", href: "/admin/finance?tab=payments", iconKey: "payments" },
  { group: "Finance", label: "Expenses", href: "/admin/finance?tab=expenses", iconKey: "expenses" },
  { group: "Finance", label: "Invoices", href: "/admin/finance?tab=invoices", iconKey: "invoices" },

  { group: "Business Insights", label: "Analytics & Reports", href: "/admin/analytics", iconKey: "analytics" },

  { group: "Settings", label: "Homepage Management", href: "/admin/homepage", iconKey: "homepage" },
  { group: "Settings", label: "Restaurant Settings", href: "/admin/settings", iconKey: "settings" },
  { group: "Settings", label: "Tax & Service Charges", href: "/admin/settings?tab=tax", iconKey: "tax" },
];

const MANAGER_NAV: AdminNavItemConfig[] = [
  { group: "Overview", label: "Operations Dashboard", href: "/admin", iconKey: "dashboard" },
  { group: "Restaurant Operations", label: "Orders", href: "/admin/orders", iconKey: "orders" },
  { group: "Restaurant Operations", label: "Kitchen Kanban Board", href: "/admin/kitchen", iconKey: "kitchen" },
  { group: "Restaurant Operations", label: "Table Management", href: "/admin/tables", iconKey: "tables" },
  { group: "Restaurant Operations", label: "Reservations", href: "/admin/reservations", iconKey: "reservations" },
  { group: "Restaurant Operations", label: "Waiter Notifications", href: "/admin/waiter/notifications", iconKey: "bell" },
  { group: "Restaurant Operations", label: "Floor Tables Monitor", href: "/admin/waiter/tables", iconKey: "myTables" },
  { group: "Restaurant Operations", label: "Take Order (POS)", href: "/admin/waiter/pos", iconKey: "takeOrder" },
  { group: "Restaurant Operations", label: "Ready to Serve", href: "/admin/waiter/ready", iconKey: "readyServe" },
  { group: "Restaurant Operations", label: "Service History", href: "/admin/waiter/history", iconKey: "history" },
  { group: "Menu Setup", label: "Menu Management", href: "/admin/menu", iconKey: "menu" },
  { group: "Menu Setup", label: "Categories", href: "/admin/categories", iconKey: "categories" },
  { group: "Menu Setup", label: "Offers & Coupons", href: "/admin/offers", iconKey: "offers" },
  { group: "Inventory", label: "Ingredients", href: "/admin/inventory?tab=ingredients", iconKey: "ingredients" },
  { group: "Inventory", label: "Stock Management", href: "/admin/inventory?tab=stock", iconKey: "stock" },
  { group: "Inventory", label: "Purchase Orders", href: "/admin/inventory?tab=po", iconKey: "po" },
  { group: "Customers", label: "Customer Management", href: "/admin/customers", iconKey: "customers" },
  { group: "Customers", label: "Reviews", href: "/admin/reviews", iconKey: "reviews" },
  { group: "Customers", label: "Loyalty & Rewards", href: "/admin/loyalty", iconKey: "loyalty" },
  { group: "Staff", label: "Staff Tasks", href: "/admin/tasks", iconKey: "tasks" },
  { group: "Staff", label: "Attendance", href: "/admin/attendance", iconKey: "attendance" },
  { group: "Business Insights", label: "Operational Reports", href: "/admin/analytics", iconKey: "analytics" },
];

const CHEF_NAV: AdminNavItemConfig[] = [
  { group: "Overview", label: "Kitchen Dashboard", href: "/admin", iconKey: "dashboard" },
  { group: "Restaurant Operations", label: "Kitchen Kanban Board", href: "/admin/kitchen", iconKey: "kitchen" },
  { group: "Restaurant Operations", label: "Live Orders Queue", href: "/admin/orders", iconKey: "orders" },
  { group: "Menu Setup", label: "Dish Availability", href: "/admin/menu", iconKey: "menu" },
  { group: "Inventory", label: "Ingredients", href: "/admin/inventory?tab=ingredients", iconKey: "ingredients" },
  { group: "Staff", label: "Kitchen Tasks", href: "/admin/tasks", iconKey: "tasks" },
];

const WAITER_NAV: AdminNavItemConfig[] = [
  { group: "Overview", label: "Service Desk", href: "/admin", iconKey: "dashboard" },
  { group: "Overview", label: "Live Notifications", href: "/admin/waiter/notifications", iconKey: "bell" },
  { group: "Restaurant Operations", label: "My Tables", href: "/admin/waiter/tables", iconKey: "myTables" },
  { group: "Restaurant Operations", label: "Take Order", href: "/admin/waiter/pos", iconKey: "takeOrder" },
  { group: "Restaurant Operations", label: "Ready to Serve", href: "/admin/waiter/ready", iconKey: "readyServe" },
  { group: "Restaurant Operations", label: "Order History", href: "/admin/waiter/history", iconKey: "history" },
  { group: "Restaurant Operations", label: "Table Management", href: "/admin/tables", iconKey: "tables" },
  { group: "Restaurant Operations", label: "Reservations", href: "/admin/reservations", iconKey: "reservations" },
];

const CASHIER_NAV: AdminNavItemConfig[] = [
  { group: "Overview", label: "Billing Desk", href: "/admin", iconKey: "dashboard" },
  { group: "Finance", label: "Payments", href: "/admin/finance?tab=payments", iconKey: "payments" },
  { group: "Finance", label: "Invoices", href: "/admin/finance?tab=invoices", iconKey: "invoices" },
  { group: "Restaurant Operations", label: "Tables & Bills", href: "/admin/tables", iconKey: "tables" },
  { group: "Restaurant Operations", label: "Orders", href: "/admin/orders", iconKey: "orders" },
];

export const ROLE_CONFIG: Record<
  StaffRole,
  {
    label: string;
    subtitle: string;
    landingRoute: string;
    navItems: AdminNavItemConfig[];
  }
> = {
  owner: {
    label: "Owner",
    subtitle: "Full cafe command, finance, inventory, staff & settings.",
    landingRoute: "/admin",
    navItems: OWNER_NAV,
  },
  manager: {
    label: "Manager",
    subtitle: "Daily operations, reservations, kitchen, stock & guest service.",
    landingRoute: "/admin",
    navItems: MANAGER_NAV,
  },
  chef: {
    label: "Chef (Kitchen)",
    subtitle: "Kitchen Kanban, prep timers, allergens & ingredient levels.",
    landingRoute: "/admin",
    navItems: CHEF_NAV,
  },
  waiter: {
    label: "Waiter (Service)",
    subtitle: "Assigned tables, ready dishes, waiter calls & reservations.",
    landingRoute: "/admin",
    navItems: WAITER_NAV,
  },
  cashier: {
    label: "Cashier (Billing)",
    subtitle: "Payments, split bills, refunds & GST invoices.",
    landingRoute: "/admin",
    navItems: CASHIER_NAV,
  },
};

export function isRouteAllowedForRole(role: StaffRole, pathname: string): boolean {
  if (pathname === "/admin/login") return true;
  const allowedBaseRoutes = ROLE_CONFIG[role].navItems.map(
    (n) => n.href.split("?")[0]
  );
  if (pathname === "/admin") return allowedBaseRoutes.includes("/admin");
  if (
    (role === "owner" || role === "manager") &&
    pathname.startsWith("/admin/waiter")
  ) {
    return true;
  }
  return allowedBaseRoutes.some(
    (route) => route !== "/admin" && pathname.startsWith(route)
  );
}

interface AdminRoleState {
  currentRole: StaffRole;
  setRole: (role: StaffRole) => void;
}

export const useAdminRoleStore = create<AdminRoleState>((set) => ({
  currentRole: "owner",
  setRole: (currentRole) => set({ currentRole }),
}));
