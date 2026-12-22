"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RotateCcw, Save } from "lucide-react";
import { CafeSettings } from "@/types";
import { SEED_SETTINGS } from "@/data";
import { adminService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { Button } from "@/components/ui";
import { ConfirmModal } from "@/components/admin/ConfirmModal";

function AdminSettingsContent() {
  const searchParams = useSearchParams();
  const isTaxTab = searchParams.get("tab") === "tax";
  const pushToast = useUIStore((s) => s.pushToast);
  const [settings, setSettings] = useState<CafeSettings>(SEED_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    adminService.getSettings().then((res) => setSettings(res.data));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.updateSettings(settings);
      pushToast({
        title: "Settings Saved",
        description: "Cafe preferences updated.",
        tone: "success",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemo = () => {
    cafeRepository.resetToSeed();
    setShowResetConfirm(false);
    pushToast({
      title: "Demo Data Reset",
      description: "Menu, categories, offers, and orders restored to initial seed.",
      tone: "success",
    });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#362019]">
            Cafe{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Settings
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Manage brand identity, tax &amp; delivery placeholders, and QR ordering behavior.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={() => setShowResetConfirm(true)}
        >
          <RotateCcw className="h-4 w-4" />
          Reset Mock Data
        </Button>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold">Cafe Name</label>
            <input
              type="text"
              value={settings.cafeName}
              onChange={(e) =>
                setSettings({ ...settings, cafeName: e.target.value })
              }
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Primary Slogan</label>
            <input
              type="text"
              value={settings.slogan}
              onChange={(e) =>
                setSettings({ ...settings, slogan: e.target.value })
              }
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Phone</label>
            <input
              type="text"
              value={settings.phone}
              onChange={(e) =>
                setSettings({ ...settings, phone: e.target.value })
              }
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Email</label>
            <input
              type="email"
              value={settings.email}
              onChange={(e) =>
                setSettings({ ...settings, email: e.target.value })
              }
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold">Cafe Address</label>
            <input
              type="text"
              value={settings.address}
              onChange={(e) =>
                setSettings({ ...settings, address: e.target.value })
              }
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">GST Tax Rate (%)</label>
            <input
              type="number"
              step="0.5"
              value={settings.taxRatePercent}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  taxRatePercent: Number(e.target.value),
                })
              }
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">
              Dine-In Service Charge (%)
            </label>
            <input
              type="number"
              step="0.5"
              value={settings.serviceChargePercent ?? 5}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  serviceChargePercent: Number(e.target.value),
                })
              }
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Delivery Charge (₹)</label>
            <input
              type="number"
              step="0.5"
              value={settings.deliveryFeeAmount}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  deliveryFeeAmount: Number(e.target.value),
                })
              }
              className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
            />
          </div>
          {isTaxTab && (
            <div className="flex items-end pb-2">
              <span className="rounded-full bg-[#FFF0E5] px-3.5 py-2 text-xs font-semibold text-[#7C1835]">
                Tax &amp; Service Charge rates apply to new consolidated bills
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-6 border-t border-[#362019]/10 pt-4 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.qrOrderingEnabled}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  qrOrderingEnabled: e.target.checked,
                })
              }
              className="h-4 w-4 accent-[#7C1835]"
            />
            Enable Table QR Ordering
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoAcceptQrOrders}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  autoAcceptQrOrders: e.target.checked,
                })
              }
              className="h-4 w-4 accent-[#7C1835]"
            />
            Auto-accept QR kitchen tickets
          </label>
        </div>

        <Button type="submit" variant="primary" size="lg" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      </form>

      <ConfirmModal
        open={showResetConfirm}
        tone="danger"
        title="Reset Demo Repository?"
        description="This restores all dishes, categories, offers, tables, and orders back to the original Brew & Bite seed data."
        confirmLabel="Reset All Data"
        onConfirm={handleResetDemo}
        onCancel={() => setShowResetConfirm(false)}
      />
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-[#6E5248]">Loading settings...</div>
      }
    >
      <AdminSettingsContent />
    </Suspense>
  );
}
