import { OrderPriority, StaffRole } from ".";

export type ServiceRequestType =
  | "call_waiter"
  | "take_order"
  | "request_bill"
  | "need_water"
  | "extra_cutlery"
  | "menu_recommendation"
  | "napkins"
  | "other_request";

export type ServiceRequestStatus =
  | "pending"
  | "assigned"
  | "accepted"
  | "attending"
  | "in_progress"
  | "escalated"
  | "completed"
  | "cancelled";

export type ServiceRequestPriority = OrderPriority;

export interface ServiceRequestTimelineStep {
  status: ServiceRequestStatus;
  label: string;
  timestamp: string;
  actorName?: string;
}

export interface ServiceRequestRecord {
  id: string;
  tableId?: string;
  tableNumber: string;
  diningSessionId?: string;
  assignedWaiterId?: string;
  assignedWaiterName?: string;
  assignedRole?: "waiter" | "manager";
  acceptedByWaiterId?: string;
  acceptedByWaiterName?: string;
  requestType: ServiceRequestType;
  requestDescription: string;
  status: ServiceRequestStatus;
  priority: ServiceRequestPriority;
  idempotencyKey?: string;
  escalationReason?: string;
  escalatedAt?: string;
  createdAt: string;
  acceptedAt?: string;
  attendingAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  timeline: ServiceRequestTimelineStep[];
}

export type WaiterNotificationType =
  | "CustomerServiceRequestCreated"
  | "CustomerServiceRequestAssigned"
  | "CustomerServiceRequestAccepted"
  | "CustomerServiceRequestCompleted"
  | "CustomerServiceRequestEscalated"
  | "WaiterOrderCreated"
  | "KitchenOrderUpdated"
  | "KitchenItemReady"
  | "BillRequested"
  | "TableAssignmentUpdated"
  | "TableSessionUpdated";

export interface WaiterNotificationRecord {
  id: string;
  userId: string; // Staff ID, e.g. "stf-4", or "manager-queue" / "all"
  userName?: string;
  targetRole: StaffRole | "all";
  tableNumber?: string;
  serviceRequestId?: string;
  orderId?: string;
  notificationType: WaiterNotificationType;
  title: string;
  message: string;
  isRead: boolean;
  isCompleted?: boolean;
  soundAlert?: boolean;
  createdAt: string;
  readAt?: string;
}

export interface WaiterPresence {
  waiterId: string;
  waiterName: string;
  station: string;
  isOnline: boolean;
  updatedAt: string;
}

export interface WaiterRealtimeEvent {
  id: string;
  event:
    | "CustomerServiceRequestCreated"
    | "CustomerServiceRequestAssigned"
    | "CustomerServiceRequestAccepted"
    | "CustomerServiceRequestCompleted"
    | "WaiterOrderCreated"
    | "KitchenOrderUpdated"
    | "KitchenItemReady"
    | "WaiterNotificationReceived"
    | "TableSessionUpdated"
    | "TableAssignmentUpdated"
    | "BillRequested"
    | "WaiterPresenceUpdated";
  timestamp: string;
  tableNumber?: string;
  assignedWaiterId?: string;
  targetRole?: StaffRole | "all";
  payload: Record<string, unknown>;
}
