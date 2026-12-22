import { NextRequest, NextResponse } from "next/server";
import { WaiterApiError, waiterBackendStore } from "@/lib/waiterBackendStore";
import { StaffRole } from "@/types";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      action:
        | "accept"
        | "attending"
        | "in_progress"
        | "complete"
        | "cancel"
        | "reassign";
      actorId?: string;
      actorName?: string;
      actorRole?: StaffRole;
      reassignWaiterId?: string;
    };

    const updated = waiterBackendStore.updateServiceRequest({
      requestId: id,
      action: body.action,
      actorId: body.actorId,
      actorName: body.actorName,
      actorRole: body.actorRole,
      reassignWaiterId: body.reassignWaiterId,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    if (err instanceof WaiterApiError) {
      return NextResponse.json(
        { success: false, code: err.code, message: err.message },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to update service request." },
      { status: 500 }
    );
  }
}
