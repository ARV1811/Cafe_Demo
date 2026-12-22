"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Download,
  Monitor,
  QrCode,
  Smartphone,
  X,
} from "lucide-react";
import { TableQrCode } from "@/components/qr-order/TableQrCode";
import { Button } from "@/components/ui";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function QuickAccessBar({
  onOpenQuickPin,
}: {
  onOpenQuickPin: () => void;
}) {
  const [installOpen, setInstallOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installNote, setInstallNote] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleTriggerBrowserInstall = async () => {
    if (!deferredPrompt) {
      setInstallNote(
        "Your browser has not surfaced a native install prompt on this HTTP preview. Follow the desktop/mobile shortcut steps below."
      );
      return;
    }
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setInstallNote(
      choice.outcome === "accepted"
        ? "Browser install prompt accepted."
        : "Install prompt dismissed — you can use the manual shortcut instructions anytime."
    );
    setDeferredPrompt(null);
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => {
            setInstallNote(null);
            setInstallOpen(true);
          }}
          className="flex items-center justify-center gap-2 rounded-2xl border border-[#FFF0E5]/18 bg-white/8 px-3 py-2.5 text-xs font-semibold text-[#FFFBF7] transition-colors hover:bg-white/15 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-[#F6D398]" />
          <span>Install / Desktop</span>
        </button>

        <button
          type="button"
          onClick={() => setQrOpen(true)}
          className="flex items-center justify-center gap-2 rounded-2xl border border-[#FFF0E5]/18 bg-white/8 px-3 py-2.5 text-xs font-semibold text-[#FFFBF7] transition-colors hover:bg-white/15 cursor-pointer"
        >
          <QrCode className="h-3.5 w-3.5 text-[#F6D398]" />
          <span>Staff Login QR</span>
        </button>

        <button
          type="button"
          onClick={onOpenQuickPin}
          className="flex items-center justify-center gap-2 rounded-2xl border border-[#F6D398]/35 bg-[#7C1835] px-3 py-2.5 text-xs font-semibold text-[#FFFBF7] transition-colors hover:bg-[#9B2848] cursor-pointer"
        >
          <Smartphone className="h-3.5 w-3.5 text-[#F6D398]" />
          <span>Quick Staff PIN</span>
        </button>
      </div>

      {/* Install App & Add to Desktop Modal */}
      <AnimatePresence>
        {installOpen && (
          <div className="fixed inset-0 z-[95] flex items-center justify-center bg-[#362019]/60 p-4 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-md rounded-3xl border border-[#362019]/15 bg-[#FFFBF7] p-6 text-[#362019] shadow-editorial space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#7C1835]">
                    Quick Terminal Setup
                  </p>
                  <h3 className="font-display text-2xl font-bold">
                    Install &amp; Add to Desktop
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInstallOpen(false)}
                  className="rounded-full p-1.5 text-[#6E5248] hover:bg-[#FFF0E5] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs leading-relaxed text-[#6E5248]">
                <div className="rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/65 p-3.5 space-y-1">
                  <p className="flex items-center gap-1.5 font-bold text-[#362019]">
                    <Monitor className="h-4 w-4 text-[#7C1835]" />
                    Desktop (Chrome / Edge)
                  </p>
                  <p>
                    Open browser menu (<strong>⋮</strong>) →{" "}
                    <strong>Cast, save, and share</strong> →{" "}
                    <strong>Create shortcut…</strong> (enable{" "}
                    <em>Open as window</em>) to pin Brew &amp; Bite Studio to your POS desktop or taskbar.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#362019]/10 bg-[#F7EFE7] p-3.5 space-y-1">
                  <p className="flex items-center gap-1.5 font-bold text-[#362019]">
                    <Smartphone className="h-4 w-4 text-[#7C1835]" />
                    Tablet &amp; Mobile (iOS / Android)
                  </p>
                  <p>
                    In Safari tap <strong>Share → Add to Home Screen</strong>, or in Android Chrome tap <strong>⋮ → Add to Home screen</strong> for full-screen waiter POS access.
                  </p>
                </div>
              </div>

              {installNote && (
                <p className="rounded-2xl bg-[#FCEBDD] px-3.5 py-2 text-xs font-medium text-[#7C1835]">
                  {installNote}
                </p>
              )}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  className="flex-1"
                  onClick={handleTriggerBrowserInstall}
                >
                  <Download className="h-4 w-4" />
                  {deferredPrompt ? "Install Now" : "Check Browser Prompt"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setInstallOpen(false)}
                >
                  Close
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Staff Login QR Modal */}
      <AnimatePresence>
        {qrOpen && (
          <div className="fixed inset-0 z-[95] flex items-center justify-center bg-[#362019]/60 p-4 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-sm rounded-3xl border border-[#362019]/15 bg-[#FFFBF7] p-6 text-center text-[#362019] shadow-editorial space-y-4"
            >
              <div className="flex items-start justify-between text-left">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#7C1835]">
                    Handheld Staff Shortcut
                  </p>
                  <h3 className="font-display text-2xl font-bold">
                    Staff Terminal QR
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setQrOpen(false)}
                  className="rounded-full p-1.5 text-[#6E5248] hover:bg-[#FFF0E5] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex justify-center rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/55 p-4">
                <TableQrCode qrPath="/login?mode=pin" tableNumber="STAFF" />
              </div>

              <p className="text-xs leading-relaxed text-[#6E5248]">
                Opens the Brew &amp; Bite Studio Staff PIN screen on another phone or tablet on your cafe network.{" "}
                <strong className="text-[#362019]">
                  Demo UI link only — not a cryptographic QR login token.
                </strong>
              </p>

              <Button
                type="button"
                variant="outline"
                size="md"
                className="w-full"
                onClick={() => setQrOpen(false)}
              >
                Done
              </Button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
