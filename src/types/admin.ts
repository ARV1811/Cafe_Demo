import { HeroSlide } from "./menu";

export type StaffRole = "owner" | "manager" | "chef" | "waiter" | "cashier";

export type AssistanceRequestType =
  | "water_refill"
  | "cutlery_napkins"
  | "waiter_help"
  | "bill_assistance";

export type AssistanceRequestStatus = "pending" | "completed";

export interface CustomerAssistanceRequest {
  id: string;
  tableNumber: string;
  diningSessionId?: string;
  requestType: AssistanceRequestType;
  note?: string;
  status: AssistanceRequestStatus;
  assignedWaiterName?: string;
  createdAt: string;
  completedAt?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  shift: string;
  isActive: boolean;
  avatarInitials: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  totalOrders: number;
  totalSpend: number;
  favoriteDish: string;
  lastVisit: string;
  preferredMode: "dine_in" | "takeaway" | "delivery";
  loyaltyPoints?: number;
  rewardsTier?: "Bronze" | "Silver" | "Gold";
}

export interface ReviewRecord {
  id: string;
  customerName: string;
  dishName: string;
  rating: number;
  comment: string;
  createdAt: string;
  status: "published" | "pending" | "featured";
  ownerReply?: string;
}

export interface AboutContentConfig {
  eyebrow: string;
  headline: string;
  storyParagraph: string;
  cafeImage: string;
  insetDishImage: string;
  insetCaption: string;
}

export interface SeasonalCollection {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  dishIds: string[];
}

export interface PromoBannerConfig {
  enabled: boolean;
  badge: string;
  text: string;
  ctaLabel: string;
  ctaLink: string;
}

export interface HomepageContent {
  heroSlides: HeroSlide[];
  featuredDishIds: string[];
  seasonalCollections: SeasonalCollection[];
  promoBanner: PromoBannerConfig;
  aboutContent: AboutContentConfig;
  updatedAt: string;
}

export interface CafeSettings {
  cafeName: string;
  slogan: string;
  secondarySlogan: string;
  phone: string;
  email: string;
  address: string;
  openingHoursWeekday: string;
  openingHoursWeekend: string;
  taxRatePercent: number;
  deliveryFeeAmount: number;
  qrOrderingEnabled: boolean;
  autoAcceptQrOrders: boolean;
  serviceChargePercent?: number;
}

export type PermissionKey =
  | "view_revenue"
  | "manage_menu"
  | "manage_categories"
  | "manage_orders"
  | "manage_kitchen"
  | "assign_chefs"
  | "override_priority"
  | "cancel_orders"
  | "manage_tables"
  | "manage_offers"
  | "manage_homepage"
  | "manage_customers"
  | "manage_reviews"
  | "manage_tasks"
  | "manage_staff"
  | "manage_settings"
  | "manage_service"
  | "manage_billing"
  | "apply_discounts"
  | "manage_reservations"
  | "manage_inventory"
  | "manage_expenses"
  | "manage_invoices"
  | "manage_loyalty"
  | "manage_attendance";

export interface Ingredient {
  id: string;
  name: string;
  category: "Dairy & Cheese" | "Produce" | "Dry Goods" | "Beverage & Coffee" | "Bakery & Dough" | "Proteins";
  unit: "kg" | "g" | "L" | "ml" | "pcs";
  currentStock: number;
  minStockLevel: number;
  costPerUnit: number;
  supplierId?: string;
  supplierName?: string;
  wastageLogged: number;
  lastUpdated: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  category: string;
  paymentTerms: string;
  isActive: boolean;
}

export type PurchaseOrderStatus = "draft" | "ordered" | "received" | "cancelled";

export interface PurchaseOrderItem {
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: string;
  unitCost: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  status: PurchaseOrderStatus;
  items: PurchaseOrderItem[];
  totalCost: number;
  expectedDate: string;
  createdAt: string;
}

export type ExpenseCategory =
  | "Ingredients & Stock"
  | "Supplier Payments"
  | "Staff Salaries"
  | "Rent & Utilities"
  | "Marketing"
  | "Maintenance & Misc";

export interface ExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  paidTo: string;
  paymentMode: "bank_transfer" | "upi" | "cash" | "card";
  notes?: string;
  createdAt: string;
}

export type AttendanceStatus = "present" | "on_break" | "checked_out" | "absent";

export interface AttendanceRecord {
  id: string;
  staffId: string;
  staffName: string;
  role: StaffRole;
  date: string;
  shift: string;
  checkInTime?: string;
  checkOutTime?: string;
  status: AttendanceStatus;
}

export interface RefundRecord {
  id: string;
  orderOrSessionRef: string;
  customerName: string;
  amount: number;
  reason: string;
  method: "upi" | "card" | "cash" | "online";
  status: "processed" | "pending";
  createdAt: string;
}

export interface RolePermissionMatrix {
  owner: PermissionKey[];
  manager: PermissionKey[];
  chef: PermissionKey[];
  waiter: PermissionKey[];
  cashier: PermissionKey[];
}

export type StaffTaskStatus =
  | "backlog"
  | "todo"
  | "in_progress"
  | "review"
  | "completed";

export type StaffTaskPriority = "low" | "medium" | "high" | "urgent";

export interface StaffTaskComment {
  id: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface StaffTask {
  id: string;
  title: string;
  description: string;
  assigneeName: string;
  priority: StaffTaskPriority;
  dueDate: string;
  status: StaffTaskStatus;
  comments: StaffTaskComment[];
  createdAt: string;
}
