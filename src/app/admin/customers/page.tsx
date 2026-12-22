"use client";

import React, { useEffect, useState } from "react";
import { Award, Mail, MessageSquareHeart, Phone, Search, Users, X } from "lucide-react";
import { CustomerRecord, Order, ReviewRecord } from "@/types";
import { adminService, orderService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { formatPrice, formatTimeAgoOrClock } from "@/lib/formatters";
import { Badge } from "@/components/ui";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [search, setSearch] = useState("");
  const [selectedGuest, setSelectedGuest] = useState<CustomerRecord | null>(
    null
  );

  useEffect(() => {
    const sync = async () => {
      const [cRes, oRes, rRes] = await Promise.all([
        adminService.getCustomers(),
        orderService.getOrders(),
        adminService.getReviews(),
      ]);
      setCustomers(cRes.data);
      setOrders(oRes.data);
      setReviews(rRes.data);
    };
    sync();
    return cafeRepository.subscribe(sync);
  }, []);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.favoriteDish.toLowerCase().includes(search.toLowerCase())
  );

  const guestOrders = selectedGuest
    ? orders.filter(
        (o) =>
          (o.customer.name ?? "").toLowerCase() ===
            selectedGuest.name.toLowerCase() ||
          o.customer.phone === selectedGuest.phone
      )
    : [];

  const guestReviews = selectedGuest
    ? reviews.filter(
        (r) =>
          r.customerName.toLowerCase() === selectedGuest.name.toLowerCase()
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#362019]">
            Customer{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Directory
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Click any guest to inspect contact details, order history, feedback, and loyalty tier.
          </p>
        </div>

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5248]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guests..."
            className="w-full rounded-full border border-[#362019]/15 bg-[#FFFBF7] py-2 pl-10 pr-4 text-xs"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#362019]/10 bg-[#FFF0E5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#6E5248]">
                <th className="px-5 py-3.5">Guest</th>
                <th className="px-4 py-3.5">Contact</th>
                <th className="px-4 py-3.5">Frequently Ordered</th>
                <th className="px-4 py-3.5">Loyalty</th>
                <th className="px-4 py-3.5">Orders</th>
                <th className="px-5 py-3.5 text-right">Total Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#362019]/8">
              {filtered.map((cust) => (
                <tr
                  key={cust.id}
                  onClick={() => setSelectedGuest(cust)}
                  className="hover:bg-[#FFF0E5]/45 cursor-pointer"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#7C1835] text-xs font-bold text-[#FFFBF7]">
                        <Users className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="font-bold text-[#362019]">{cust.name}</p>
                        <p className="text-[11px] text-[#6E5248]">
                          Last visit: {cust.lastVisit}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#6E5248]">
                    <p>{cust.phone}</p>
                    <p>{cust.email}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-[#362019]">
                    {cust.favoriteDish}
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge variant="burgundy">
                      {cust.rewardsTier ?? "Bronze"} • {cust.loyaltyPoints ?? 0} pts
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-[#362019]">
                    {cust.totalOrders}
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold text-[#7C1835]">
                    {formatPrice(cust.totalSpend)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Profile Modal */}
      {selectedGuest && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#362019]/50 p-4 backdrop-blur-xs">
          <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#362019]/15 bg-[#FFFBF7] p-6 shadow-editorial space-y-5">
            <div className="flex items-start justify-between border-b border-[#362019]/10 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-2xl font-bold text-[#362019]">
                    {selectedGuest.name}
                  </h2>
                  <Badge variant="burgundy">
                    {selectedGuest.rewardsTier ?? "Bronze"}
                  </Badge>
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#6E5248]">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3 text-[#7C1835]" />
                    {selectedGuest.phone}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3 w-3 text-[#7C1835]" />
                    {selectedGuest.email}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGuest(null)}
                aria-label="Close guest profile"
                className="rounded-full p-2 text-[#362019] hover:bg-[#FFF0E5] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-2xl bg-[#FFF0E5]/70 p-4 text-xs">
              <div>
                <p className="text-[#6E5248]">Lifetime Spend</p>
                <p className="font-display text-lg font-bold text-[#7C1835]">
                  {formatPrice(selectedGuest.totalSpend)}
                </p>
              </div>
              <div>
                <p className="text-[#6E5248]">Orders</p>
                <p className="font-display text-lg font-bold text-[#362019]">
                  {selectedGuest.totalOrders}
                </p>
              </div>
              <div>
                <p className="text-[#6E5248]">Loyalty Points</p>
                <p className="font-display text-lg font-bold text-[#362019] inline-flex items-center gap-1">
                  <Award className="h-4 w-4 text-[#7C1835]" />
                  {selectedGuest.loyaltyPoints ?? 0}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6E5248]">
                Frequently Ordered
              </p>
              <p className="mt-1 text-sm font-semibold text-[#362019]">
                {selectedGuest.favoriteDish}
              </p>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6E5248] mb-2">
                Recent Order History ({guestOrders.length})
              </p>
              {guestOrders.length === 0 ? (
                <p className="text-xs text-[#6E5248]">
                  No live session orders linked today.
                </p>
              ) : (
                <div className="space-y-2">
                  {guestOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between rounded-2xl border border-[#362019]/10 bg-white p-3 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#362019]">
                          #{ord.orderNumber}
                        </span>{" "}
                        • {formatTimeAgoOrClock(ord.createdAt)}
                        <p className="text-[#6E5248]">
                          {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                        </p>
                      </div>
                      <span className="font-bold text-[#7C1835]">
                        {formatPrice(ord.totalAmount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {guestReviews.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#6E5248] mb-2">
                  Guest Feedback
                </p>
                {guestReviews.map((rv) => (
                  <div
                    key={rv.id}
                    className="rounded-2xl bg-[#FFF0E5]/60 p-3 text-xs space-y-1"
                  >
                    <p className="inline-flex items-center gap-1 font-bold text-[#7C1835]">
                      <MessageSquareHeart className="h-3.5 w-3.5" />
                      {rv.dishName} ({rv.rating}/5★)
                    </p>
                    <p className="text-[#362019]">&ldquo;{rv.comment}&rdquo;</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
