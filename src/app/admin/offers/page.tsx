"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Tag, Trash2, Edit3 } from "lucide-react";
import { DiscountType, Offer, OfferKind } from "@/types";
import { offerService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { Badge, Button } from "@/components/ui";
import { ConfirmModal } from "@/components/admin/ConfirmModal";

export default function AdminOffersPage() {
  const pushToast = useUIStore((s) => s.pushToast);

  const [offers, setOffers] = useState<Offer[]>([]);
  const [editing, setEditing] = useState<Offer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Offer | null>(null);

  const [title, setTitle] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [offerKind, setOfferKind] = useState<OfferKind>("percentage");
  const [discountType, setDiscountType] = useState<DiscountType>("percentage");
  const [discountValue, setDiscountValue] = useState("15");
  const [minOrderAmount, setMinOrderAmount] = useState("20");
  const [maxDiscountAmount, setMaxDiscountAmount] = useState("15");
  const [startDate, setStartDate] = useState("2026-12-01");
  const [expiryDate, setExpiryDate] = useState("2027-06-30");
  const [usageLimit, setUsageLimit] = useState("200");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  const loadOffers = useCallback(async () => {
    const res = await offerService.getOffers(true);
    setOffers(res.data);
  }, []);

  useEffect(() => {
    loadOffers();
    return cafeRepository.subscribe(loadOffers);
  }, [loadOffers]);

  const populateForm = (offer: Offer) => {
    setEditing(offer);
    setTitle(offer.title);
    setCouponCode(offer.couponCode);
    setOfferKind(offer.offerKind ?? "percentage");
    setDiscountType(offer.discountType ?? "percentage");
    setDiscountValue(String(offer.discountValue ?? 15));
    setMinOrderAmount(String(offer.minOrderAmount ?? 20));
    setMaxDiscountAmount(
      offer.maxDiscountAmount ? String(offer.maxDiscountAmount) : ""
    );
    setStartDate(offer.startDate ?? "2026-12-01");
    setExpiryDate(offer.expiryDate ?? "2027-06-30");
    setUsageLimit(String(offer.usageLimit ?? 250));
    setDescription(offer.description);
    setIsActive(offer.isActive !== false);
  };

  const resetForm = () => {
    setEditing(null);
    setTitle("");
    setCouponCode("");
    setDescription("");
    setIsActive(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !couponCode.trim()) {
      pushToast({
        title: "Offer title and coupon code are required",
        tone: "warning",
      });
      return;
    }

    const val = Number(discountValue) || 10;
    const highlightTag =
      discountType === "percentage" ? `${val}% OFF` : `SAVE ₹${val}`;

    const payload = {
      badge: offerKind.replace("_", " ").toUpperCase(),
      title: title.trim(),
      subtitle: `Code: ${couponCode.trim().toUpperCase()}`,
      description:
        description.trim() ||
        `Enjoy ${highlightTag} on orders over ₹${minOrderAmount}.`,
      couponCode: couponCode.trim().toUpperCase(),
      discountType,
      discountValue: val,
      minOrderAmount: Number(minOrderAmount) || 0,
      maxDiscountAmount: maxDiscountAmount
        ? Number(maxDiscountAmount)
        : undefined,
      offerKind,
      startDate,
      expiryDate,
      usageLimit: Number(usageLimit) || 100,
      usedCount: editing?.usedCount ?? 0,
      validUntil: `Valid ${startDate} – ${expiryDate}`,
      highlightTag,
      image: editing?.image ?? "/images/hero-pizza.jpg",
      accentTone: editing?.accentTone ?? ("burgundy" as const),
      isActive,
    };

    if (editing) {
      await offerService.updateOffer(editing.id, payload);
      pushToast({ title: "Offer & Coupon updated", tone: "success" });
    } else {
      await offerService.createOffer(payload);
      pushToast({
        title: "New Offer Published",
        description: `Code ${payload.couponCode} is now active in Cart & Offers.`,
        tone: "success",
      });
    }
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#362019]">
            Offers &amp;{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Coupons
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Manage promo codes, BOGO treats, combos, and seasonal banners synced to checkout.
          </p>
        </div>
        {editing && (
          <Button variant="outline" size="md" onClick={resetForm}>
            <Plus className="h-4 w-4" />
            New Offer
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {offers.map((offer) => (
            <div
              key={offer.id}
              className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#7C1835] px-3 py-0.5 text-xs font-bold text-[#FFFBF7]">
                      <Tag className="h-3 w-3 text-[#F6D398]" />
                      {offer.couponCode}
                    </span>
                    <Badge variant={offer.isActive !== false ? "golden" : "outline"}>
                      {offer.isActive !== false ? "Active" : "Inactive"}
                    </Badge>
                    <span className="text-xs font-semibold text-[#7C1835]">
                      {offer.highlightTag}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold text-[#362019]">
                    {offer.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#6E5248]">
                    {offer.description}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      offerService.updateOffer(offer.id, {
                        isActive: offer.isActive === false,
                      })
                    }
                    className="rounded-full border border-[#362019]/15 px-3 py-1 text-[11px] font-semibold cursor-pointer"
                  >
                    {offer.isActive !== false ? "Pause" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => populateForm(offer)}
                    aria-label={`Edit ${offer.title}`}
                    className="rounded-full p-2 text-[#6E5248] hover:bg-[#FFF0E5] cursor-pointer"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(offer)}
                    aria-label={`Delete ${offer.title}`}
                    className="rounded-full p-2 text-[#6E5248] hover:bg-[#7C1835]/10 hover:text-[#7C1835] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 border-t border-[#362019]/8 pt-2.5 text-[11px] text-[#6E5248]">
                <span>Min Order: ₹{offer.minOrderAmount ?? 0}</span>
                {offer.maxDiscountAmount && (
                  <span>Max Cap: ₹{offer.maxDiscountAmount}</span>
                )}
                <span>
                  Usage: {offer.usedCount ?? 0} / {offer.usageLimit ?? "∞"}
                </span>
                <span>{offer.validUntil}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSave}
            className="sticky top-24 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-editorial space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-[#362019]">
              {editing ? `Edit ${editing.couponCode}` : "Create Promo Offer"}
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-semibold">Coupon / Offer Name *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Sunset Coffee Treat"
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold">Coupon Code *</label>
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="SUNSET20"
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm font-mono uppercase"
                />
              </div>

              <div>
                <label className="text-xs font-semibold">Offer Category</label>
                <select
                  value={offerKind}
                  onChange={(e) => setOfferKind(e.target.value as OfferKind)}
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-sm"
                >
                  <option value="percentage">Percentage Discount</option>
                  <option value="fixed">Fixed Discount</option>
                  <option value="first_order">First-Order Discount</option>
                  <option value="combo">Combo Offer</option>
                  <option value="bogo">Buy One Get One</option>
                  <option value="time_limited">Time-Limited Offer</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold">Discount Type</label>
                <select
                  value={discountType}
                  onChange={(e) =>
                    setDiscountType(e.target.value as DiscountType)
                  }
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-sm"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="flat">Fixed Amount (₹)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold">Discount Value</label>
                <input
                  type="number"
                  min={1}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold">Min Order (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold">Max Discount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={maxDiscountAmount}
                  onChange={(e) => setMaxDiscountAmount(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold">Expiry Date</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold">Usage Limit</label>
                <input
                  type="number"
                  min={1}
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-[#7C1835]"
                  />
                  Active immediately
                </label>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain offer terms for guests..."
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
              />
            </div>

            <Button type="submit" variant="primary" size="md" className="w-full">
              {editing ? "Save Offer Changes" : "Publish Offer & Coupon"}
            </Button>
          </form>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        tone="danger"
        title="Delete Offer & Coupon?"
        description={`Deleting "${deleteTarget?.title}" will also deactivate promo code ${deleteTarget?.couponCode} in checkout.`}
        confirmLabel="Delete Offer"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await offerService.deleteOffer(deleteTarget.id);
          pushToast({ title: "Offer deleted", tone: "success" });
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
