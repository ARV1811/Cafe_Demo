import { NextRequest, NextResponse } from "next/server";
import { waiterBackendStore } from "@/lib/waiterBackendStore";
import { StaffRole } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const role = (searchParams.get("role") || "waiter") as StaffRole;
  const waiterId = searchParams.get("waiterId") || "all";

  const state = waiterBackendStore.getState();
  const data = state.notifications.filter((n) => {
    if (role === "owner" || role === "manager" || waiterId === "all") return true;
    return n.userId === waiterId || n.userId === "all";
  });

  return NextResponse.json({ success: true, data });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      notificationId?: string;
      waiterId?: string;
      markAllRead?: boolean;
      markCompleted?: boolean;
    };

    const data = waiterBackendStore.markNotifications(body);
    return NextResponse.json({ success: true, data });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to update notifications." },
      { status: 500 }
    );
  }
}
