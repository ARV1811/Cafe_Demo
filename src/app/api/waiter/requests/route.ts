import { NextRequest, NextResponse } from "next/server";
import { WaiterApiError, waiterBackendStore } from "@/lib/waiterBackendStore";
import {
  ServiceRequestPriority,
  ServiceRequestType,
  StaffRole,
} from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const role = (searchParams.get("role") || "waiter") as StaffRole;
  const waiterId = searchParams.get("waiterId") || "all";
  const tableNumber = searchParams.get("table")?.toUpperCase();

  const state = waiterBackendStore.getState();
  const data = state.serviceRequests.filter((req) => {
    if (tableNumber) return req.tableNumber.toUpperCase() === tableNumber;
    if (role === "owner" || role === "manager" || waiterId === "all") return true;
    return !req.assignedWaiterId || req.assignedWaiterId === waiterId;
  });

  return NextResponse.json({ success: true, data });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      tableNumber: string;
      diningSessionId?: string;
      requestType: ServiceRequestType;
      requestDescription?: string;
      priority?: ServiceRequestPriority;
      idempotencyKey?: string;
    };

    const result = waiterBackendStore.createServiceRequest(body);
    return NextResponse.json({
      success: true,
      data: result.request,
      deduplicated: result.deduplicated,
    });
  } catch (err) {
    if (err instanceof WaiterApiError) {
      return NextResponse.json(
        { success: false, code: err.code, message: err.message },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { success: false, message: "Unable to create service request." },
      { status: 500 }
    );
  }
}
