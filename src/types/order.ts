import { CartItemCustomization } from "./cart";
import { CustomerInfo } from "./customer";

export type OrderStatus =
  | "order_placed"
  | "accepted"
  | "preparing"
  | "ready"
  | "served"
  | "cancelled";

export type OrderPriority = "normal" | "high" | "urgent";

export type DiningMode = "dine_in" | "takeaway" | "delivery";

export type PaymentMethod = "cash" | "upi" | "card" | "online";

export type PaymentStatus = "paid" | "pending_cash";

export type OrderItemKitchenStatus =
  | "ordered"
  | "preparing"
  | "ready"
  | "served";

export interface OrderLineItem {
  id?: string;
  menuItemId: string;
  name: string;
  image: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  customization: CartItemCustomization;
  itemStatus?: OrderItemKitchenStatus;
  readyQuantity?: number;
  servedQuantity?: number;
  readyAt?: string;
  servedAt?: string;
}

export interface OrderTimelineStep {
  status: OrderStatus;
  label: string;
  description: string;
  completed: boolean;
  active: boolean;
  timestamp?: string;
}

export interface CreateOrderPayload {
  items: OrderLineItem[];
  diningMode: DiningMode;
  tableNumber?: string;
  diningSessionId?: string;
  customer: CustomerInfo;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  whatsappSharedAt?: string;
  couponCode?: string;
  orderInstructions?: string;
  createdByRole?: "customer" | "waiter" | "manager" | "owner";
  createdByWaiterId?: string;
  createdByWaiterName?: string;
  idempotencyKey?: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  deliveryFee: number;
  totalAmount: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  diningMode: DiningMode;
  tableNumber?: string;
  diningSessionId?: string;
  customer: CustomerInfo;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  whatsappSharedAt?: string;
  couponCode?: string;
  orderInstructions?: string;
  items: OrderLineItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  deliveryFee: number;
  totalAmount: number;
  estimatedPrepMinutes: number;
  priority?: OrderPriority;
  priorityReason?: string;
  assignedChefId?: string;
  assignedChefName?: string;
  assignedWaiterId?: string;
  assignedWaiterName?: string;
  servedByName?: string;
  createdByRole?: "customer" | "waiter" | "manager" | "owner";
  createdByWaiterId?: string;
  createdByWaiterName?: string;
  idempotencyKey?: string;
  kitchenNudgedAt?: string;
  allergenNotes?: string;
  acceptedAt?: string;
  preparingStartedAt?: string;
  readyAt?: string;
  servedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  partialPayments?: Array<{
    id: string;
    method: PaymentMethod;
    amount: number;
    paidAt: string;
  }>;
  refundedAmount?: number;
  createdAt: string;
  updatedAt: string;
  timeline: OrderTimelineStep[];
}
