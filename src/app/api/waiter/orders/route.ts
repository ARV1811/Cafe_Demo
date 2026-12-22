import { NextRequest, NextResponse } from "next/server";
import { WaiterApiError, waiterBackendStore } from "@/lib/waiterBackendStore";
import { CreateOrderPayload, OrderStatus } from "@/types";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreateOrderPayload & {
      idempotencyKey?: string;
      createdByRole?: "customer" | "waiter" | "manager" | "owner";
      createdByWaiterId?: string;
      createdByWaiterName?: string;
    };

    const result = waiterBackendStore.createTableOrder(body);
    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err) {
    if (err instanceof WaiterApiError) {
      return NextResponse.json(
        { success: false, code: err.code, message: err.message },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { success: false, message: "Unable to create table order." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      orderId: string;
      action: "mark_item_ready" | "serve_items" | "order_status";
      itemIndices?: number[];
      status?: OrderStatus;
      waiterId?: string;
      waiterName?: string;
    };

    const updated = waiterBackendStore.updateOrderOrItems(body);
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    if (err instanceof WaiterApiError) {
      return NextResponse.json(
        { success: false, code: err.code, message: err.message },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { success: false, message: "Unable to update kitchen/order items." },
      { status: 500 }
    );
  }
}
