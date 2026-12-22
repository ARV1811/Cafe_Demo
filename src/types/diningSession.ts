import { Order, PaymentMethod } from "./order";

export type DiningSessionStatus =
  | "active"
  | "bill_requested"
  | "paid"
  | "closed"
  | "expired";

export interface DiningSession {
  id: string;
  sessionCode: string; // e.g., "T12-104"
  tableId: string;
  tableNumber: string;
  status: DiningSessionStatus;
  orderIds: string[];
  guestName?: string;
  guestPhone?: string;
  paymentId?: string;
  paymentMethod?: PaymentMethod;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  closedAt?: string;
}

export interface ConsolidatedBill {
  session: DiningSession;
  orders: Order[];
  orderCount: number;
  totalItemsCount: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  serviceCharge: number;
  totalPayable: number;
}

export type PaymentVerificationStatus =
  | "pending"
  | "verified"
  | "failed"
  | "cancelled";

export interface PaymentAttempt {
  id: string;
  sessionId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentVerificationStatus;
  referenceCode: string;
  failureReason?: string;
  customerName?: string;
  customerPhone?: string;
  createdAt: string;
  verifiedAt?: string;
}
