export type TableZone = "Indoor Lounge" | "Garden Patio" | "Window Alcove" | "Chef Counter";

export type TableStatus = "available" | "occupied" | "reserved" | "cleaning";

export type ReservationStatus =
  | "confirmed"
  | "seated"
  | "completed"
  | "cancelled";

export interface Reservation {
  id: string;
  guestName: string;
  guestPhone: string;
  guestEmail?: string;
  partySize: number;
  tableId: string;
  tableNumber: string;
  reservedAt: string;
  durationMinutes: number;
  status: ReservationStatus;
  notes?: string;
  createdAt: string;
}

export interface Table {
  id: string;
  tableNumber: string;
  seats: number;
  zone: TableZone;
  status?: TableStatus;
  activeOrderNumber?: string;
  assignedWaiterId?: string;
  assignedWaiterName?: string;
  mergedWithTableNumbers?: string[];
  isActive: boolean;
  qrPath: string;
}
