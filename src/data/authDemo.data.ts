import { StaffRole } from "@/types";
import { SEED_STAFF } from "./admin.data";

export interface DemoRoleCardConfig {
  role: StaffRole;
  title: string;
  subtitle: string;
  description: string;
  badgeText: string;
  landingRoute: string;
  defaultStaffId: string;
  defaultName: string;
  defaultEmail: string;
  samplePassword: string;
  samplePin: string;
}

export interface DemoEmployeeCredential {
  id: string;
  name: string;
  email: string;
  username: string;
  role: StaffRole;
  shift: string;
  avatarInitials: string;
  demoPin: string;
  demoPassword: string;
}

export const DEMO_DISCLAIMER_TEXT =
  "Frontend Demo Authentication Only — Non-sensitive demo session preferences are stored locally in your browser. Production security requires backend verification.";

export const DEMO_ROLE_CARDS: DemoRoleCardConfig[] = [
  {
    role: "owner",
    title: "Owner – Command Center",
    subtitle: "Executive & Financial Oversight",
    description:
      "Revenue P&L, staff governance, menu publishing, offers, inventory, and cafe settings.",
    badgeText: "Full Access",
    landingRoute: "/admin",
    defaultStaffId: "stf-1",
    defaultName: "Clara Moretti",
    defaultEmail: "clara@brewandbite.cafe",
    samplePassword: "owner123",
    samplePin: "1111",
  },
  {
    role: "manager",
    title: "Manager – Operations",
    subtitle: "Floor, Waiters & Stock Control",
    description:
      "Live floor monitoring, waiter assignments, escalations, reservations, and stock alerts.",
    badgeText: "Floor Lead",
    landingRoute: "/admin",
    defaultStaffId: "stf-2",
    defaultName: "Liam Vance",
    defaultEmail: "liam@brewandbite.cafe",
    samplePassword: "manager123",
    samplePin: "2222",
  },
  {
    role: "chef",
    title: "Chef – Kitchen",
    subtitle: "Kitchen Display & Prep Queue",
    description:
      "Sequential ticket queue, item-level ready dispatch, prep timers, and allergen alerts.",
    badgeText: "KDS Pass",
    landingRoute: "/admin",
    defaultStaffId: "stf-3",
    defaultName: "Mateo Rossi",
    defaultEmail: "mateo@brewandbite.cafe",
    samplePassword: "chef123",
    samplePin: "3333",
  },
  {
    role: "waiter",
    title: "Waiter – Service",
    subtitle: "Tables, Live Calls & Mobile POS",
    description:
      "Guest calls, table status cards, assisted menu/POS ordering, and partial item serving.",
    badgeText: "Table Service",
    landingRoute: "/admin",
    defaultStaffId: "stf-4",
    defaultName: "Nora Patel",
    defaultEmail: "nora@brewandbite.cafe",
    samplePassword: "waiter123",
    samplePin: "4444",
  },
  {
    role: "cashier",
    title: "Cashier – Billing",
    subtitle: "Consolidated Bills & GST",
    description:
      "Session settlement, split payments, authorized discounts, receipts, and GST invoices.",
    badgeText: "Settlement",
    landingRoute: "/admin",
    defaultStaffId: "stf-7",
    defaultName: "Kavita Joshi",
    defaultEmail: "kavita@brewandbite.cafe",
    samplePassword: "cashier123",
    samplePin: "5555",
  },
];

const PIN_MAP: Record<string, string> = {
  "stf-1": "1111",
  "stf-2": "2222",
  "stf-3": "3333",
  "stf-5": "3344",
  "stf-4": "4444",
  "stf-6": "4455",
  "stf-7": "5555",
};

const PASSWORD_MAP: Record<StaffRole, string> = {
  owner: "owner123",
  manager: "manager123",
  chef: "chef123",
  waiter: "waiter123",
  cashier: "cashier123",
};

export const DEMO_STAFF_CREDENTIALS: DemoEmployeeCredential[] = SEED_STAFF.filter(
  (s) => s.isActive
).map((member) => ({
  id: member.id,
  name: member.name,
  email: member.email,
  username: member.email.split("@")[0],
  role: member.role,
  shift: member.shift,
  avatarInitials: member.avatarInitials,
  demoPin: PIN_MAP[member.id] ?? "0000",
  demoPassword: PASSWORD_MAP[member.role] ?? "demo123",
}));
