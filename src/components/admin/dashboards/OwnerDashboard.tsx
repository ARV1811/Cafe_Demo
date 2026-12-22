"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarClock,
  ChefHat,
  CreditCard,
  DollarSign,
  Kanban,
  MessageSquareWarning,
  PackageOpen,
  Plus,
  QrCode,
  ReceiptText,
  Repeat,
  Tag,
  TrendingUp,
  UserPlus,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { cafeRepository } from "@/repositories/cafeRepository";
import {
  CustomerRecord,
  DiningSession,
  ExpenseRecord,
  Ingredient,
  MenuItem,
  Order,
  Reservation,
  ReviewRecord,
  StaffMember,
  Table,
} from "@/types";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge, Button } from "@/components/ui";
import { cn } from "@/lib/utils";

type AnalyticsPeriod = "daily" | "weekly" | "monthly" | "yearly";

const PERIOD_SERIES: Record<
  AnalyticsPeriod,
  Array<{ label: string; revenue: number; expenses: number }>
> = {
  daily: [
    { label: "9 AM", revenue: 4200, expenses: 1900 },
    { label: "11 AM", revenue: 7800, expenses: 2400 },
    { label: "1 PM", revenue: 13400, expenses: 4100 },
    { label: "4 PM", revenue: 9100, expenses: 2700 },
    { label: "7 PM", revenue: 16800, expenses: 5200 },
    { label: "9 PM", revenue: 11200, expenses: 3300 },
  ],
  weekly: [
    { label: "Mon", revenue: 31800, expenses: 14200 },
    { label: "Tue", revenue: 36400, expenses: 15800 },
    { label: "Wed", revenue: 41200, expenses: 17100 },
    { label: "Thu", revenue: 45900, expenses: 18400 },
    { label: "Fri", revenue: 63400, expenses: 24600 },
    { label: "Sat", revenue: 78900, expenses: 29400 },
    { label: "Sun", revenue: 71100, expenses: 26800 },
  ],
  monthly: [
    { label: "Wk 1", revenue: 292000, expenses: 128000 },
    { label: "Wk 2", revenue: 338000, expenses: 141000 },
    { label: "Wk 3", revenue: 368700, expenses: 152400 },
    { label: "Wk 4", revenue: 412500, expenses: 164800 },
  ],
  yearly: [
    { label: "Q1", revenue: 3420000, expenses: 1510000 },
    { label: "Q2", revenue: 3890000, expenses: 1640000 },
    { label: "Q3", revenue: 4210000, expenses: 1750000 },
    { label: "Q4", revenue: 4680000, expenses: 1890000 },
  ],
};

const PEAK_HOURS = [
  { hour: "9 AM", pct: 42 },
  { hour: "12 PM", pct: 76 },
  { hour: "2 PM", pct: 88 },
  { hour: "5 PM", pct: 64 },
  { hour: "8 PM", pct: 100 },
  { hour: "10 PM", pct: 70 },
];

export function OwnerDashboard() {
  const [period, setPeriod] = useState<AnalyticsPeriod>("weekly");
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [sessions, setSessions] = useState<DiningSession[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);

  useEffect(() => {
    const sync = () => {
      const snap = cafeRepository.getSnapshot();
      setMenuItems(snap.menuItems);
      setOrders(snap.orders);
      setStaff(snap.staff);
      setTables(snap.tables);
      setSessions(snap.diningSessions);
      setReviews(snap.reviews);
      setExpenses(snap.expenses);
      setIngredients(snap.ingredients);
      setReservations(snap.reservations);
      setCustomers(snap.customers);
    };
    sync();
    return cafeRepository.subscribe(sync);
  }, []);

  const validOrders = orders.filter((o) => o.status !== "cancelled");
  const liveOrderRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
  const todaysRevenue = 24800 + liveOrderRevenue;
  const todaysOrdersCount = 28 + validOrders.length;
  const averageOrderValue =
    validOrders.length > 0
      ? Math.round(liveOrderRevenue / validOrders.length)
      : 685;

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const periodSeries = PERIOD_SERIES[period];
  const periodRevenueSum =
    periodSeries.reduce((s, p) => s + p.revenue, 0) + liveOrderRevenue;
  const periodExpenseSum =
    period === "daily"
      ? Math.round(totalExpenses * 0.12)
      : period === "weekly"
        ? totalExpenses
        : periodSeries.reduce((s, p) => s + p.expenses, 0);
  const estimatedNetProfit = periodRevenueSum - periodExpenseSum;

  const activeTablesCount = tables.filter((t) => t.status === "occupied").length;
  const openSessions = sessions.filter(
    (s) => s.status === "active" || s.status === "bill_requested"
  );
  const unpaidTotal = openSessions.reduce((sum, sess) => {
    const sessOrders = validOrders.filter(
      (o) => o.diningSessionId === sess.id || sess.orderIds.includes(o.id)
    );
    return sum + sessOrders.reduce((sSum, o) => sSum + o.totalAmount, 0);
  }, 0);

  const activeKitchenOrders = validOrders.filter((o) => o.status !== "served");
  const delayedOrders = activeKitchenOrders.filter(
    (o) =>
      (Date.now() - new Date(o.createdAt).getTime()) / 60_000 >=
      o.estimatedPrepMinutes
  );

  const availableCount = menuItems.filter(
    (m) =>
      m.availabilityStatus === "available" && m.publishStatus === "published"
  ).length;
  const unavailableDishes = menuItems.filter(
    (m) =>
      m.availabilityStatus !== "available" || m.publishStatus !== "published"
  );
  const lowStockIngredients = ingredients.filter(
    (i) => i.currentStock <= i.minStockLevel
  );
  const upcomingReservations = reservations.filter(
    (r) => r.status === "confirmed"
  );
  const pendingOrLowReviews = reviews.filter(
    (r) => r.status === "pending" || r.rating <= 4
  );

  // Order type breakdown
  const dineInCount = validOrders.filter((o) => o.diningMode === "dine_in").length || 4;
  const takeawayCount = validOrders.filter((o) => o.diningMode === "takeaway").length || 1;
  const deliveryCount = validOrders.filter((o) => o.diningMode === "delivery").length || 1;
  const modeTotal = Math.max(1, dineInCount + takeawayCount + deliveryCount);

  const bestSelling = [...menuItems]
    .sort((a, b) => b.reviewCount - a.reviewCount)
    .slice(0, 3);
  const leastSelling = [...menuItems]
    .sort((a, b) => a.reviewCount - b.reviewCount)
    .slice(0, 3);

  const repeatCustomers = customers.filter((c) => c.totalOrders >= 5).length;

  const recentOrders = [...orders]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 5);

  const maxChartVal = Math.max(
    1,
    ...periodSeries.flatMap((d) => [d.revenue, d.expenses])
  );

  const overviewKpis = [
    {
      label: "Today's Revenue",
      value: formatPrice(todaysRevenue),
      delta: "+14.2% vs yesterday",
      icon: DollarSign,
      highlight: true,
    },
    {
      label: "Today's Orders",
      value: String(todaysOrdersCount),
      delta: `${validOrders.length} active queue tickets`,
      icon: ReceiptText,
    },
    {
      label: "Average Order Value",
      value: formatPrice(averageOrderValue),
      delta: "Across dine-in & takeaway",
      icon: TrendingUp,
    },
    {
      label: "Active Tables",
      value: `${activeTablesCount} / ${tables.length}`,
      delta: `${openSessions.length} open dining tabs`,
      icon: QrCode,
    },
    {
      label: "Unpaid Bills",
      value: formatPrice(unpaidTotal),
      delta: `${openSessions.length} pending settlement`,
      icon: CreditCard,
    },
    {
      label: "Kitchen Activity",
      value: `${activeKitchenOrders.length} Active`,
      delta: `${staff.filter((s) => s.role === "chef" && s.isActive).length} chefs on shift`,
      icon: ChefHat,
    },
    {
      label: "Menu Availability",
      value: `${availableCount} / ${menuItems.length}`,
      delta: `${unavailableDishes.length} paused or draft`,
      icon: UtensilsCrossed,
    },
    {
      label: "Total Expenses",
      value: formatPrice(totalExpenses),
      delta: `${expenses.length} recorded entries`,
      icon: Wallet,
    },
    {
      label: "Est. Net Profit",
      value: formatPrice(Math.max(0, periodRevenueSum - periodExpenseSum)),
      delta: `${period} margin overview`,
      icon: BarChart3,
    },
  ];

  const attentionItems = [
    {
      title: "Delayed Orders",
      count: delayedOrders.length,
      detail:
        delayedOrders.length > 0
          ? delayedOrders.map((o) => `#${o.orderNumber}`).join(", ")
          : "All tickets on schedule",
      href: "/admin/kitchen",
      cta: "Kitchen Board",
      icon: AlertTriangle,
      alert: delayedOrders.length > 0,
    },
    {
      title: "Unavailable Dishes",
      count: unavailableDishes.length,
      detail:
        unavailableDishes.length > 0
          ? unavailableDishes
              .slice(0, 2)
              .map((d) => d.name)
              .join(", ")
          : "All dishes live",
      href: "/admin/menu",
      cta: "Menu Setup",
      icon: UtensilsCrossed,
      alert: unavailableDishes.length > 0,
    },
    {
      title: "Pending Payments",
      count: openSessions.length,
      detail: `${formatPrice(unpaidTotal)} open table tabs`,
      href: "/admin/finance?tab=payments",
      cta: "Finance Desk",
      icon: CreditCard,
      alert: openSessions.some((s) => s.status === "bill_requested"),
    },
    {
      title: "Customer Complaints",
      count: pendingOrLowReviews.length,
      detail:
        pendingOrLowReviews.length > 0
          ? "Feedback awaiting response"
          : "No unresolved complaints",
      href: "/admin/reviews",
      cta: "Reviews",
      icon: MessageSquareWarning,
      alert: pendingOrLowReviews.length > 0,
    },
    {
      title: "Low Stock Ingredients",
      count: lowStockIngredients.length,
      detail:
        lowStockIngredients.length > 0
          ? lowStockIngredients.map((i) => i.name).join(", ")
          : "All ingredients above minimum",
      href: "/admin/inventory?tab=stock",
      cta: "Restock",
      icon: PackageOpen,
      alert: lowStockIngredients.length > 0,
    },
    {
      title: "Upcoming Reservations",
      count: upcomingReservations.length,
      detail:
        upcomingReservations.length > 0
          ? `${upcomingReservations[0].guestName} • Table ${upcomingReservations[0].tableNumber}`
          : "No upcoming bookings today",
      href: "/admin/reservations",
      cta: "View Calendar",
      icon: CalendarClock,
      alert: upcomingReservations.length > 0,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7C1835]">
            Business Command Center
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#362019]">
            Owner{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Overview
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Complete visibility across revenue, expenses, kitchen pace, inventory, and reservations.
          </p>
        </div>

        <Link href="/admin/menu/new">
          <Button variant="primary" size="md">
            <Plus className="h-4 w-4" />
            Add New Dish
          </Button>
        </Link>
      </div>

      {/* 9 Business Overview Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {overviewKpis.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              className={`rounded-3xl border border-[#362019]/10 p-5 shadow-card ${
                card.highlight
                  ? "bg-[#7C1835] text-[#FFFBF7]"
                  : "bg-[#FFFBF7] text-[#362019]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    card.highlight ? "text-[#F6D398]" : "text-[#6E5248]"
                  }`}
                >
                  {card.label}
                </span>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-2xl ${
                    card.highlight
                      ? "bg-white/15 text-[#F6D398]"
                      : "bg-[#FFF0E5] text-[#7C1835]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 font-display text-2xl font-bold sm:text-3xl">
                {card.value}
              </p>
              <p
                className={`mt-1 text-xs ${
                  card.highlight ? "text-[#FFF0E5]/85" : "text-[#6E5248]"
                }`}
              >
                {card.delta}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[#7C1835]">
          Quick Actions
        </p>
        <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Add New Dish", href: "/admin/menu/new", icon: Plus },
            { label: "Create Offer", href: "/admin/offers", icon: Tag },
            { label: "Manage Tables", href: "/admin/tables", icon: QrCode },
            { label: "Reservations", href: "/admin/reservations", icon: CalendarClock },
            { label: "Invite Staff", href: "/admin/staff", icon: UserPlus },
            { label: "Stock & Inventory", href: "/admin/inventory", icon: PackageOpen },
          ].map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.label}
                href={act.href}
                className="flex items-center gap-2 rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/55 px-3.5 py-2.5 text-xs font-semibold text-[#362019] transition-colors hover:border-[#7C1835] hover:bg-[#7C1835] hover:text-[#FFFBF7]"
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{act.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Exception Monitoring */}
      <div className="rounded-3xl border border-[#7C1835]/15 bg-[#FFFBF7] p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#7C1835]">
              Exception Monitoring
            </p>
            <h2 className="font-display text-xl font-bold text-[#362019]">
              Needs Attention
            </h2>
          </div>
          <Link href="/admin/kitchen">
            <Button variant="outline" size="sm">
              <Kanban className="h-3.5 w-3.5" />
              Kitchen Board
            </Button>
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {attentionItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                  item.alert
                    ? "border-[#7C1835]/30 bg-[#FFF0E5]/85 hover:border-[#7C1835]"
                    : "border-[#362019]/10 bg-white hover:border-[#7C1835]/35"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Icon className="h-4 w-4 text-[#7C1835]" />
                    <Badge variant={item.alert ? "burgundy" : "cream"}>
                      {item.count}
                    </Badge>
                  </div>
                  <p className="mt-2.5 text-sm font-bold text-[#362019]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#6E5248] line-clamp-2">
                    {item.detail}
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#7C1835]">
                  {item.cta}
                  <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Business Analytics with Date Filters */}
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#7C1835]">
              Business Analytics
            </p>
            <h2 className="font-display text-2xl font-bold text-[#362019]">
              Revenue, Expenses &amp; Performance
            </h2>
          </div>

          <div className="flex rounded-full border border-[#362019]/15 bg-[#FFFBF7] p-1">
            {(["daily", "weekly", "monthly", "yearly"] as AnalyticsPeriod[]).map(
              (p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer",
                    period === p
                      ? "bg-[#7C1835] text-[#FFFBF7]"
                      : "text-[#6E5248] hover:text-[#362019]"
                  )}
                >
                  {p}
                </button>
              )
            )}
          </div>
        </div>

        {/* Revenue vs Expenses + Profit & Loss Summary */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-bold text-[#362019]">
                  Revenue vs Expenses ({period})
                </h3>
                <p className="text-xs text-[#6E5248]">
                  Burgundy = Gross Revenue • Peach = Operating Expenses
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#7C1835]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#7C1835]" />
                  {formatPrice(periodRevenueSum)}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#6E5248]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F6A078]" />
                  {formatPrice(periodExpenseSum)}
                </span>
              </div>
            </div>

            <div className="mt-7 flex h-56 items-end justify-between gap-3">
              {periodSeries.map((bar) => {
                const revPct = Math.round((bar.revenue / maxChartVal) * 100);
                const expPct = Math.round((bar.expenses / maxChartVal) * 100);
                return (
                  <div
                    key={bar.label}
                    className="flex flex-1 flex-col items-center gap-2 h-full justify-end"
                  >
                    <div className="flex h-full w-full max-w-[54px] items-end justify-center gap-1 rounded-2xl bg-[#FFF0E5]/70 p-1.5">
                      <div
                        className="w-1/2 rounded-lg bg-[#7C1835] transition-all duration-500"
                        style={{ height: `${Math.max(8, revPct)}%` }}
                        title={`Revenue: ${formatPrice(bar.revenue)}`}
                      />
                      <div
                        className="w-1/2 rounded-lg bg-[#F6A078] transition-all duration-500"
                        style={{ height: `${Math.max(6, expPct)}%` }}
                        title={`Expenses: ${formatPrice(bar.expenses)}`}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-[#362019]">
                      {bar.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* P&L + Order Type + Customer Retention */}
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card space-y-3">
              <h3 className="font-display text-lg font-bold text-[#362019]">
                Profit &amp; Loss Overview
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[#6E5248]">
                  <span>Gross Revenue</span>
                  <span className="font-bold text-[#362019]">
                    {formatPrice(periodRevenueSum)}
                  </span>
                </div>
                <div className="flex justify-between text-[#6E5248]">
                  <span>Operating Expenses</span>
                  <span className="font-bold text-[#7C1835]">
                    -{formatPrice(periodExpenseSum)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#362019]/10 pt-2 text-sm font-bold text-emerald-800">
                  <span>Estimated Net Profit</span>
                  <span>{formatPrice(estimatedNetProfit)}</span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card space-y-3">
              <h3 className="font-display text-lg font-bold text-[#362019]">
                Order Type Breakdown
              </h3>
              {[
                { label: "Dine-in (QR & Table)", count: dineInCount, color: "bg-[#7C1835]" },
                { label: "Takeaway", count: takeawayCount, color: "bg-[#F6A078]" },
                { label: "Delivery", count: deliveryCount, color: "bg-[#F6D398]" },
              ].map((m) => {
                const pct = Math.round((m.count / modeTotal) * 100);
                return (
                  <div key={m.label} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="font-medium text-[#362019]">{m.label}</span>
                      <span className="font-bold text-[#6E5248]">{pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#FFF0E5]">
                      <div
                        className={`h-full rounded-full ${m.color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Best & Least Selling + Peak Hours + Customer Growth */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#362019]">
                Best &amp; Least Selling Dishes
              </h3>
              <Link
                href="/admin/menu"
                className="text-xs font-semibold text-[#7C1835] hover:underline"
              >
                Menu
              </Link>
            </div>

            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                Top Performers
              </p>
              {bestSelling.map((dish) => (
                <div
                  key={dish.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFF0E5]/60 p-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl">
                      <Image
                        src={dish.image}
                        alt={dish.name}
                        fill
                        unoptimized={dish.image.startsWith("data:")}
                        sizes="36px"
                        className="object-cover"
                      />
                    </div>
                    <span className="truncate font-bold text-[#362019]">
                      {dish.name}
                    </span>
                  </div>
                  <span className="shrink-0 font-semibold text-[#7C1835]">
                    {dish.reviewCount} orders
                  </span>
                </div>
              ))}

              <p className="pt-2 text-[11px] font-bold uppercase tracking-wider text-[#6E5248]">
                Least Selling (Candidate for Offers)
              </p>
              {leastSelling.map((dish) => (
                <div
                  key={dish.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#362019]/8 bg-white px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium text-[#362019]">
                    {dish.name}
                  </span>
                  <span className="shrink-0 text-[#6E5248]">
                    {dish.reviewCount} orders
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card lg:col-span-4 space-y-4">
            <h3 className="font-display text-xl font-bold text-[#362019]">
              Peak Business Hours
            </h3>
            <div className="space-y-3 pt-1">
              {PEAK_HOURS.map((slot) => (
                <div key={slot.hour} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-semibold text-[#362019]">
                      {slot.hour}
                    </span>
                    <span className="text-[#6E5248]">{slot.pct}% capacity</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#FFF0E5]">
                    <div
                      className="h-full rounded-full bg-[#7C1835]"
                      style={{ width: `${slot.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card lg:col-span-3 flex flex-col justify-between space-y-4">
            <div>
              <h3 className="font-display text-xl font-bold text-[#362019]">
                Guest Growth
              </h3>
              <p className="mt-1 text-xs text-[#6E5248]">
                Loyalty &amp; repeat visits tracked in directory.
              </p>
            </div>

            <div className="space-y-3">
              <div className="rounded-2xl bg-[#FFF0E5]/70 p-3.5">
                <p className="flex items-center gap-1.5 text-xs text-[#6E5248]">
                  <Users className="h-3.5 w-3.5 text-[#7C1835]" />
                  Registered Profiles
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-[#362019]">
                  {customers.length}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFF0E5]/70 p-3.5">
                <p className="flex items-center gap-1.5 text-xs text-[#6E5248]">
                  <Repeat className="h-3.5 w-3.5 text-[#7C1835]" />
                  Repeat Guests (5+ visits)
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-[#7C1835]">
                  {repeatCustomers} (
                  {customers.length
                    ? Math.round((repeatCustomers / customers.length) * 100)
                    : 0}
                  %)
                </p>
              </div>
            </div>

            <Link
              href="/admin/customers"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C1835] hover:underline"
            >
              Open Customer Directory
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Orders Feed */}
      <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#7C1835]">
              Live Order Feed
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-[#362019]">
              Recent Orders
            </h2>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C1835] hover:underline"
          >
            View All Orders
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#362019]/10 text-[11px] font-semibold uppercase tracking-wider text-[#6E5248]">
                <th className="pb-3">Order</th>
                <th className="pb-3">Guest / Mode</th>
                <th className="pb-3">Items</th>
                <th className="pb-3">Time</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#362019]/8">
              {recentOrders.map((order) => (
                <tr key={order.id} className="hover:bg-[#FFF0E5]/40">
                  <td className="py-3.5 font-bold text-[#362019]">
                    #{order.orderNumber}
                  </td>
                  <td className="py-3.5">
                    <p className="font-medium text-[#362019]">
                      {order.customer.name || "Guest"}
                    </p>
                    <p className="text-xs text-[#6E5248]">
                      {order.tableNumber
                        ? `Table ${order.tableNumber}`
                        : order.diningMode.replace("_", " ")}
                    </p>
                  </td>
                  <td className="py-3.5 text-xs text-[#6E5248]">
                    {order.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
                  </td>
                  <td className="py-3.5 text-xs text-[#6E5248]">
                    {formatTimeAgoOrClock(order.createdAt)}
                  </td>
                  <td className="py-3.5">
                    <Badge
                      variant={
                        order.status === "served"
                          ? "golden"
                          : order.status === "cancelled"
                            ? "outline"
                            : "burgundy"
                      }
                    >
                      {order.status.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="py-3.5 text-right font-bold text-[#7C1835]">
                    {formatPrice(order.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
