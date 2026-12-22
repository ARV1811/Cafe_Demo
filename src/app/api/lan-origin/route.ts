import os from "os";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function detectLanIpv4(): string | null {
  const nets = os.networkInterfaces();
  const candidates: string[] = [];

  for (const [name, addrs] of Object.entries(nets)) {
    if (!addrs) continue;
    // Skip virtual/tunnel adapters when a real Wi-Fi/Ethernet IP exists
    const isVirtual = /virtual|vmware|vbox|hyper-v|wsl|docker|loopback|tailscale/i.test(
      name
    );
    for (const net of addrs) {
      if (net.family === "IPv4" && !net.internal) {
        if (!isVirtual) {
          return net.address;
        }
        candidates.push(net.address);
      }
    }
  }

  return candidates[0] ?? null;
}

export async function GET(request: NextRequest) {
  const hostHeader = request.headers.get("host") || "";
  const portMatch = hostHeader.match(/:(\d+)$/);
  const port = portMatch?.[1] || "3005";
  const protocol = request.headers.get("x-forwarded-proto") || "http";
  const ipv4 = detectLanIpv4();

  const origin = ipv4
    ? `${protocol}://${ipv4}${port === "80" || port === "443" ? "" : `:${port}`}`
    : `${protocol}://${hostHeader || `localhost:${port}`}`;

  return NextResponse.json({
    ipv4,
    port,
    origin,
  });
}
