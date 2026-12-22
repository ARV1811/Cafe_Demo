import { NextRequest, NextResponse } from "next/server";
import { WaiterApiError, waiterBackendStore } from "@/lib/waiterBackendStore";
import { StaffRole } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const role = (searchParams.get("role") || "waiter") as StaffRole;
  const waiterId = searchParams.get("waiterId") || "all";
  const tableFilter = searchParams.get("table")?.toUpperCase();

  const state = waiterBackendStore.getState();

  // Filter requests & notifications based on role & table
  const visibleRequests = state.serviceRequests.filter((req) => {
    if (tableFilter) return req.tableNumber.toUpperCase() === tableFilter;
    if (role === "owner" || role === "manager" || waiterId === "all") return true;
    return !req.assignedWaiterId || req.assignedWaiterId === waiterId;
  });

  const visibleNotifications = state.notifications.filter((n) => {
    if (tableFilter) return false; // Never expose internal staff notifications to customers
    if (role === "owner" || role === "manager" || waiterId === "all") return true;
    return n.userId === waiterId || n.userId === "all";
  });

  return NextResponse.json({
    success: true,
    data: {
      tables: state.tables,
      staff: state.staff,
      orders: tableFilter
        ? state.orders.filter(
            (o) => o.tableNumber?.toUpperCase() === tableFilter
          )
        : state.orders,
      diningSessions: tableFilter
        ? state.diningSessions.filter(
            (s) => s.tableNumber.toUpperCase() === tableFilter
          )
        : state.diningSessions,
      serviceRequests: visibleRequests,
      notifications: visibleNotifications,
      waiterPresence: state.waiterPresence,
      escalationTimeoutSeconds: state.escalationTimeoutSeconds,
      updatedAt: state.updatedAt,
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as
      | { action: "presence"; waiterId: string; isOnline: boolean; station?: string }
      | {
          action: "assign_waiter";
          tableNumberOrId: string;
          waiterId?: string;
          waiterName?: string;
        };

    if (body.action === "presence") {
      const next = waiterBackendStore.setWaiterPresence({
        waiterId: body.waiterId,
        isOnline: body.isOnline,
        station: body.station,
      });
      return NextResponse.json({
        success: true,
        data: { waiterPresence: next.waiterPresence },
      });
    }

    if (body.action === "assign_waiter") {
      const result = waiterBackendStore.assignWaiterToTable({
        tableNumberOrId: body.tableNumberOrId,
        waiterId: body.waiterId,
        waiterName: body.waiterName,
      });
      return NextResponse.json({
        success: true,
        data: { table: result.table, tables: result.state.tables },
      });
    }

    return NextResponse.json(
      { success: false, message: "Unsupported action" },
      { status: 400 }
    );
  } catch (err) {
    if (err instanceof WaiterApiError) {
      return NextResponse.json(
        { success: false, code: err.code, message: err.message },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to update waiter state." },
      { status: 500 }
    );
  }
}
