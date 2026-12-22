"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Award,
  BarChart3,
  Bell,
  BellRing,
  Boxes,
  CalendarClock,
  CheckCheck,
  ChefHat,
  ClipboardCheck,
  ClipboardList,
  Coffee,
  CreditCard,
  ExternalLink,
  FileSpreadsheet,
  FolderTree,
  Globe,
  History,
  Kanban,
  LayoutDashboard,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu as MenuIcon,
  MessageSquareHeart,
  Package,
  Percent,
  PlusCircle,
  QrCode,
  ReceiptText,
  Settings,
  Shield,
  Tag,
  Truck,
  UserCog,
  Users,
  Utensils,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from "lucide-react";
import {
  AdminNavGroup,
  AdminNavItemConfig,
  ROLE_CONFIG,
  isRouteAllowedForRole,
  useAdminRoleStore,
} from "@/store/useAdminRoleStore";
import { useWaiterWorkspaceStore } from "@/store/useWaiterWorkspaceStore";
import { useDemoAuthStore } from "@/store/useDemoAuthStore";
import { useUIStore } from "@/store";
import { useWaiterRealtime } from "@/hooks/useWaiterRealtime";
import { waiterService } from "@/services/waiterService";
import { formatTimeAgoOrClock } from "@/lib/formatters";
import { StaffRole } from "@/types";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<
  AdminNavItemConfig["iconKey"],
  React.ComponentType<{ className?: string }>
> = {
  dashboard: LayoutDashboard,
  bell: BellRing,
  myTables: LayoutGrid,
  takeOrder: PlusCircle,
  readyServe: Utensils,
  history: History,
  menu: UtensilsCrossed,
  categories: FolderTree,
  orders: ReceiptText,
  kitchen: Kanban,
  tasks: ClipboardList,
  tables: QrCode,
  reservations: CalendarClock,
  offers: Tag,
  homepage: Globe,
  customers: Users,
  reviews: MessageSquareHeart,
  loyalty: Award,
  analytics: BarChart3,
  staff: UserCog,
  attendance: ClipboardCheck,
  permissions: Shield,
  ingredients: Package,
  stock: Boxes,
  suppliers: Truck,
  po: FileSpreadsheet,
  payments: CreditCard,
  expenses: Wallet,
  invoices: ReceiptText,
  settings: Settings,
  tax: Percent,
};

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifPopoverOpen, setNotifPopoverOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentRole = useAdminRoleStore((s) => s.currentRole);
  const setRole = useAdminRoleStore((s) => s.setRole);
  const roleMeta = ROLE_CONFIG[currentRole];
  const currentTab = searchParams.get("tab");

  const isSignedIn = useDemoAuthStore((s) => s.isSignedIn);
  const demoSession = useDemoAuthStore((s) => s.session);
  const switchDemoRole = useDemoAuthStore((s) => s.switchRole);
  const logoutDemo = useDemoAuthStore((s) => s.logoutDemo);
  const pushToast = useUIStore((s) => s.pushToast);

  const isAuthScreen = pathname === "/admin/login";

  const enableRealtimeBell =
    !isAuthScreen &&
    (currentRole === "waiter" ||
      currentRole === "manager" ||
      currentRole === "owner");

  useWaiterRealtime({ mode: "staff", enabled: enableRealtimeBell });

  const notifications = useWaiterWorkspaceStore((s) => s.notifications);
  const requests = useWaiterWorkspaceStore((s) => s.requests);
  const activeWaiterId = useWaiterWorkspaceStore((s) => s.activeWaiterId);
  const soundEnabled = useWaiterWorkspaceStore((s) => s.soundEnabled);
  const setSoundEnabled = useWaiterWorkspaceStore((s) => s.setSoundEnabled);
  const setNotifications = useWaiterWorkspaceStore((s) => s.setNotifications);
  const connected = useWaiterWorkspaceStore((s) => s.connected);

  const unreadNotifications = notifications.filter((n) => !n.isRead);
  const pendingCallsCount = requests.filter(
    (r) => r.status !== "completed" && r.status !== "cancelled"
  ).length;

  useEffect(() => {
    if (isAuthScreen) return;
    if (!isRouteAllowedForRole(currentRole, pathname)) {
      router.replace(roleMeta.landingRoute);
    }
  }, [isAuthScreen, currentRole, pathname, router, roleMeta.landingRoute]);

  const handleRoleSwitch = (nextRole: StaffRole) => {
    switchDemoRole(nextRole);
    setRole(nextRole);
    const nextMeta = ROLE_CONFIG[nextRole];
    if (!isRouteAllowedForRole(nextRole, pathname)) {
      router.push(nextMeta.landingRoute);
    }
  };

  const handleLogout = () => {
    logoutDemo();
    pushToast({
      title: "Signed out of Brew & Bite Studio",
      description: "Demo session cleared. You can choose another staff role anytime.",
      tone: "burgundy",
    });
    router.push("/login");
  };

  const isNavActive = (href: string) => {
    const [basePath, query] = href.split("?");
    if (basePath === "/admin") return pathname === "/admin";
    if (!pathname.startsWith(basePath)) return false;

    if (query) {
      const targetTab = new URLSearchParams(query).get("tab");
      if (currentTab) return currentTab === targetTab;
      // Default first tab matches when no ?tab= query param is present
      const siblings = roleMeta.navItems.filter(
        (n) => n.href.split("?")[0] === basePath
      );
      return siblings[0]?.href === href;
    }

    // Items without query params only highlight when no tab param overrides them
    if (currentTab) {
      const hasTabSibling = roleMeta.navItems.some((n) =>
        n.href.startsWith(`${basePath}?tab=`)
      );
      if (hasTabSibling) return false;
    }
    return true;
  };

  const groupedNav = useMemo(() => {
    const order: AdminNavGroup[] = [];
    const map = new Map<AdminNavGroup, AdminNavItemConfig[]>();
    roleMeta.navItems.forEach((item) => {
      if (!map.has(item.group)) {
        map.set(item.group, []);
        order.push(item.group);
      }
      map.get(item.group)!.push(item);
    });
    return order.map((group) => ({ group, items: map.get(group)! }));
  }, [roleMeta.navItems]);

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <nav className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4">
      {groupedNav.map(({ group, items }) => (
        <div key={group} className="space-y-1">
          <p className="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#6E5248]/80">
            {group}
          </p>
          {items.map((item) => {
            const Icon = ICON_MAP[item.iconKey];
            const active = isNavActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "group relative flex items-center gap-3 rounded-2xl px-3.5 py-2 text-[13px] font-medium transition-colors",
                  active
                    ? "text-[#FFFBF7]"
                    : "text-[#362019]/85 hover:bg-[#FFF0E5] hover:text-[#7C1835]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId={
                      onNavigate
                        ? "activeAdminMobileSidebarPill"
                        : "activeAdminSidebarPill"
                    }
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-2xl bg-[#7C1835] shadow-burgundy"
                  />
                )}
                <Icon
                  className={cn(
                    "relative z-10 h-4 w-4 shrink-0",
                    active ? "text-[#F6D398]" : "text-[#7C1835]"
                  )}
                />
                <span className="relative z-10 truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const showMenuPreview =
    currentRole === "owner" ||
    currentRole === "manager" ||
    currentRole === "waiter";

  if (isAuthScreen) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[#FFF0E5]/45 text-[#362019]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:z-30 lg:flex lg:h-screen lg:w-72 lg:flex-col lg:overflow-hidden border-r border-[#362019]/10 bg-[#FFFBF7]">
        <div className="flex shrink-0 items-center gap-2.5 border-b border-[#362019]/10 px-5 py-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#7C1835] text-[#FFFBF7] shadow-burgundy">
            {currentRole === "chef" ? (
              <ChefHat className="h-5 w-5" />
            ) : (
              <Coffee className="h-5 w-5" />
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-bold leading-none text-[#362019]">
              Brew &amp; Bite{" "}
              <span className="font-script text-xl font-normal text-[#7C1835]">
                Studio
              </span>
            </p>
            <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6E5248]">
              {roleMeta.label}
            </p>
          </div>
        </div>

        {renderSidebarLinks()}

        {showMenuPreview && (
          <div className="shrink-0 border-t border-[#362019]/10 p-4">
            <Link
              href="/menu"
              className="flex items-center justify-center gap-2 rounded-full border border-[#7C1835]/25 bg-white px-4 py-2 text-xs font-semibold text-[#7C1835] transition-colors hover:bg-[#7C1835] hover:text-[#FFFBF7]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Preview Customer Menu
            </Link>
          </div>
        )}
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-[70] bg-[#362019]/45 backdrop-blur-xs lg:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 z-[75] flex h-screen w-72 flex-col overflow-hidden bg-[#FFFBF7] shadow-editorial lg:hidden"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-[#362019]/10 px-4 py-4">
                <span className="font-display text-lg font-bold text-[#362019]">
                  {roleMeta.label} Studio
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close admin sidebar"
                  className="rounded-full p-1.5 text-[#362019] hover:bg-[#FFF0E5] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderSidebarLinks(() => setMobileMenuOpen(false))}
              {showMenuPreview && (
                <div className="shrink-0 border-t border-[#362019]/10 p-4">
                  <Link
                    href="/menu"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-full border border-[#7C1835]/25 bg-white px-4 py-2 text-xs font-semibold text-[#7C1835] transition-colors hover:bg-[#7C1835] hover:text-[#FFFBF7]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Preview Customer Menu
                  </Link>
                </div>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-72">
        {/* Top Admin Bar */}
        <header className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 border-b border-[#362019]/10 bg-[#FFFBF7]/95 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin navigation"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#362019]/15 bg-white text-[#362019] lg:hidden cursor-pointer"
            >
              <MenuIcon className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7C1835]">
                {roleMeta.label} Workspace
              </p>
              <p className="truncate text-xs text-[#6E5248] hidden sm:block">
                {roleMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {enableRealtimeBell && (
              <div className="relative flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  title={
                    soundEnabled ? "Mute alert chime" : "Enable alert chime"
                  }
                  aria-label="Toggle notification chime"
                  className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-[#362019]/12 bg-white text-[#39251F] hover:border-[#7D1838]/40 cursor-pointer"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-[#7D1838]" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[#6E5248]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setNotifPopoverOpen((v) => !v)}
                  aria-label="Open live notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#362019]/15 bg-white text-[#39251F] hover:border-[#7D1838]/40 cursor-pointer"
                >
                  <Bell className="h-4 w-4 text-[#7D1838]" />
                  {unreadNotifications.length > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7D1838] px-1 text-[10px] font-bold text-[#FFF9F3]">
                      {unreadNotifications.length > 9
                        ? "9+"
                        : unreadNotifications.length}
                    </span>
                  )}
                </button>

                {notifPopoverOpen && (
                  <div className="fixed inset-x-3 top-16 z-50 rounded-3xl border border-[#362019]/15 bg-[#FFF9F3] p-4 shadow-editorial sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96">
                    <div className="flex items-center justify-between border-b border-[#362019]/10 pb-2.5">
                      <div>
                        <p className="font-display text-base font-bold text-[#39251F]">
                          Live Alerts ({unreadNotifications.length} unread)
                        </p>
                        <p className="text-[11px] text-[#6E5248]">
                          {connected ? "SSE Stream Connected" : "Syncing alerts..."}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {unreadNotifications.length > 0 && (
                          <button
                            type="button"
                            onClick={async () => {
                              const next = await waiterService.markNotifications({
                                markAllRead: true,
                                waiterId: activeWaiterId,
                              });
                              setNotifications(next);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-[#FCEBDD] px-2.5 py-1 text-[11px] font-semibold text-[#7D1838] cursor-pointer"
                          >
                            <CheckCheck className="h-3 w-3" />
                            Mark read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setNotifPopoverOpen(false)}
                          className="rounded-full p-1 text-[#6E5248] hover:bg-[#FCEBDD] cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                      {notifications.length === 0 ? (
                        <p className="py-6 text-center text-xs text-[#6E5248]">
                          No alerts yet. Customer table calls and ready dishes appear here.
                        </p>
                      ) : (
                        notifications.slice(0, 6).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={async () => {
                              const next = await waiterService.markNotifications({
                                notificationId: n.id,
                              });
                              setNotifications(next);
                              setNotifPopoverOpen(false);
                              router.push("/admin/waiter/notifications");
                            }}
                            className={cn(
                              "w-full rounded-2xl border p-2.5 text-left transition-colors cursor-pointer",
                              n.isRead
                                ? "border-[#362019]/10 bg-white/75"
                                : "border-[#7D1838]/25 bg-[#FCEBDD]/55"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#39251F]">
                                {n.title}
                              </span>
                              <span className="text-[10px] text-[#6E5248]">
                                {formatTimeAgoOrClock(n.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[11px] text-[#6E5248]">
                              {n.message}
                            </p>
                          </button>
                        ))
                      )}
                    </div>

                    <div className="mt-3 border-t border-[#362019]/10 pt-2.5 text-center">
                      <Link
                        href="/admin/waiter/notifications"
                        onClick={() => setNotifPopoverOpen(false)}
                        className="text-xs font-semibold text-[#7D1838] hover:underline"
                      >
                        Open Notification Center →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            <label
              htmlFor="admin-role-switcher"
              className="hidden sm:inline text-xs font-medium text-[#6E5248]"
            >
              View as:
            </label>
            <select
              id="admin-role-switcher"
              value={currentRole}
              onChange={(e) => handleRoleSwitch(e.target.value as StaffRole)}
              className="rounded-full border border-[#362019]/15 bg-[#FFF0E5] px-3.5 py-1.5 text-xs font-semibold text-[#7C1835] focus:border-[#7C1835] focus:outline-none cursor-pointer"
            >
              <option value="owner">Owner (Command)</option>
              <option value="manager">Manager (Operations)</option>
              <option value="chef">Chef (Kitchen)</option>
              <option value="waiter">Waiter (Service)</option>
              <option value="cashier">Cashier (Billing)</option>
            </select>

            {mounted && isSignedIn && demoSession ? (
              <div className="flex items-center gap-1.5">
                <span
                  title={`Demo session (${demoSession.authMethod})`}
                  className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#362019]/12 bg-white px-3 py-1.5 text-xs font-semibold text-[#362019]"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#7C1835] text-[10px] font-bold text-[#F6D398]">
                    {demoSession.avatarInitials}
                  </span>
                  <span>{demoSession.displayName.split(" ")[0]}</span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Log out of demo session"
                  aria-label="Logout of demo studio"
                  className="inline-flex items-center gap-1 rounded-full border border-[#362019]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#362019] transition-colors hover:border-[#7C1835] hover:text-[#7C1835] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#7C1835]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#7C1835] transition-colors hover:bg-[#7C1835] hover:text-[#FFFBF7]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Studio Login</span>
              </Link>
            )}
          </div>
        </header>

        <main
          className={cn(
            "min-w-0 flex-1 p-4 sm:p-6 lg:p-8",
            currentRole === "waiter" && "pb-24 lg:pb-8"
          )}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar for Waiters */}
      {currentRole === "waiter" && (
        <nav
          aria-label="Waiter Mobile Quick Navigation"
          className="fixed inset-x-3 bottom-3 z-50 flex items-center justify-around rounded-full border border-[#362019]/12 bg-[#FFF9F3]/95 px-2 py-2 shadow-editorial backdrop-blur-md lg:hidden"
        >
          {[
            { href: "/admin", label: "Desk", icon: LayoutDashboard, badge: pendingCallsCount },
            {
              href: "/admin/waiter/notifications",
              label: "Alerts",
              icon: BellRing,
              badge: unreadNotifications.length,
            },
            { href: "/admin/waiter/tables", label: "Tables", icon: LayoutGrid },
            { href: "/admin/waiter/pos", label: "Order", icon: PlusCircle },
            { href: "/admin/waiter/ready", label: "Serve", icon: Utensils },
          ].map((item) => {
            const NavIcon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-col items-center gap-0.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors",
                  active ? "text-[#7D1838]" : "text-[#6E5248]"
                )}
              >
                <NavIcon className="h-4 w-4" />
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute right-1 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#7D1838] px-1 text-[9px] font-bold text-[#FFF9F3]">
                    {item.badge > 9 ? "9+" : item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
