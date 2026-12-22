import { NextRequest } from "next/server";
import { waiterBackendStore } from "@/lib/waiterBackendStore";
import { StaffRole } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const role = (searchParams.get("role") || "waiter") as StaffRole;
  const waiterId = searchParams.get("waiterId") || "all";
  const tableFilter = searchParams.get("table")?.toUpperCase();

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (eventName: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(
              `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`
            )
          );
        } catch {
          // Stream closed
        }
      };

      // Initial snapshot ping
      send("connected", {
        ok: true,
        role,
        waiterId,
        timestamp: new Date().toISOString(),
      });

      const unsubscribe = waiterBackendStore.subscribe((evt) => {
        // Table-scoped customer stream
        if (tableFilter) {
          if (
            evt.tableNumber &&
            evt.tableNumber.toUpperCase() === tableFilter
          ) {
            send(evt.event, evt);
          }
          return;
        }

        // Manager & Owner can monitor all events
        if (role === "owner" || role === "manager" || waiterId === "all") {
          send(evt.event, evt);
          return;
        }

        // Waiter receives only their targeted table/notification events or general table session updates
        if (
          evt.targetRole === "all" ||
          !evt.assignedWaiterId ||
          evt.assignedWaiterId === waiterId
        ) {
          send(evt.event, evt);
        }
      });

      const heartbeat = setInterval(() => {
        send("ping", { timestamp: new Date().toISOString() });
      }, 20_000);

      request.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
