"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";

interface TableQrCodeProps {
  qrPath: string;
  tableNumber: string;
  baseUrl?: string;
}

export function TableQrCode({
  qrPath,
  tableNumber,
  baseUrl,
}: TableQrCodeProps) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [resolvedUrl, setResolvedUrl] = useState<string>("");
  const [lanOrigin, setLanOrigin] = useState<string>("");

  useEffect(() => {
    if (baseUrl?.trim()) return;
    if (typeof window === "undefined") return;
    const isLocal =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isLocal) {
      setLanOrigin(window.location.origin);
      return;
    }

    let cancelled = false;
    fetch("/api/lan-origin")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { origin?: string } | null) => {
        if (!cancelled && data?.origin) {
          setLanOrigin(data.origin);
        }
      })
      .catch(() => {
        // Fallback to window.location.origin below
      });
    return () => {
      cancelled = true;
    };
  }, [baseUrl]);

  useEffect(() => {
    const origin =
      baseUrl?.trim().replace(/\/+$/, "") ||
      lanOrigin.replace(/\/+$/, "") ||
      (typeof window !== "undefined" ? window.location.origin : "");
    const fullUrl = `${origin}${qrPath}`;
    setResolvedUrl(fullUrl);

    QRCode.toDataURL(fullUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: "#362019",
        light: "#FFFBF7",
      },
      errorCorrectionLevel: "M",
    })
      .then((url) => setDataUrl(url))
      .catch(() => setDataUrl(""));
  }, [qrPath, baseUrl, lanOrigin]);

  return (
    <div className="flex flex-col items-center gap-2.5">
      {dataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={dataUrl}
          alt={`Scannable QR code for Table ${tableNumber}`}
          className="h-44 w-44 rounded-2xl border border-[#362019]/15 bg-[#FFFBF7] p-2 shadow-xs"
        />
      ) : (
        <div className="flex h-44 w-44 items-center justify-center rounded-2xl border border-[#362019]/15 bg-[#FFFBF7] text-xs text-[#6E5248]">
          Generating QR...
        </div>
      )}

      <p className="max-w-full break-all text-center font-mono text-[11px] text-[#6E5248]">
        {resolvedUrl}
      </p>

      {dataUrl && (
        <a
          href={dataUrl}
          download={`brew-bite-table-${tableNumber}.png`}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#362019]/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#362019] hover:border-[#7C1835] hover:text-[#7C1835]"
        >
          <Download className="h-3.5 w-3.5" />
          Download QR PNG
        </a>
      )}
    </div>
  );
}
