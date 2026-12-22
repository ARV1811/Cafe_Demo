"use client";

import React, { useEffect, useState } from "react";
import { MessageSquareHeart, Send, Star } from "lucide-react";
import { ReviewRecord } from "@/types";
import { adminService } from "@/services";
import { useUIStore } from "@/store";
import { Badge, Button } from "@/components/ui";

export default function AdminReviewsPage() {
  const pushToast = useUIStore((s) => s.pushToast);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    adminService.getReviews().then((res) => setReviews(res.data));
  }, []);

  const handleStatusChange = async (
    id: string,
    status: ReviewRecord["status"]
  ) => {
    const res = await adminService.updateReview(id, { status });
    setReviews(res.data);
    pushToast({ title: `Review marked ${status}`, tone: "success" });
  };

  const handleReplySubmit = async (id: string) => {
    const text = replyDrafts[id]?.trim();
    if (!text) return;
    const res = await adminService.updateReview(id, {
      ownerReply: text,
      status: "published",
    });
    setReviews(res.data);
    setReplyDrafts((prev) => ({ ...prev, [id]: "" }));
    pushToast({ title: "Reply published", tone: "success" });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#362019]">
          Guest{" "}
          <span className="font-script font-normal text-[#7C1835]">
            Reviews
          </span>
        </h1>
        <p className="mt-1 text-sm text-[#6E5248]">
          Feature standout guest feedback on the homepage and respond to dish reviews.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reviews.map((rev) => (
          <div
            key={rev.id}
            className="flex flex-col justify-between rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card space-y-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <MessageSquareHeart className="h-4 w-4 text-[#7C1835]" />
                    <span className="font-bold text-[#362019]">
                      {rev.customerName}
                    </span>
                    <Badge
                      variant={
                        rev.status === "featured"
                          ? "burgundy"
                          : rev.status === "published"
                            ? "golden"
                            : "outline"
                      }
                    >
                      {rev.status}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-[#6E5248]">
                    {rev.dishName} • {rev.createdAt}
                  </p>
                </div>

                <div className="flex items-center gap-0.5">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="h-3.5 w-3.5 fill-[#F6D398] text-[#D99B38]"
                    />
                  ))}
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#362019]">
                &ldquo;{rev.comment}&rdquo;
              </p>

              {rev.ownerReply && (
                <div className="mt-3 rounded-2xl bg-[#FFF0E5] p-3 text-xs text-[#6E5248]">
                  <span className="font-semibold text-[#7C1835]">
                    Owner Reply:{" "}
                  </span>
                  {rev.ownerReply}
                </div>
              )}
            </div>

            <div className="space-y-3 border-t border-[#362019]/10 pt-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleStatusChange(rev.id, "featured")}
                  className="rounded-full border border-[#7C1835]/25 bg-[#FFF0E5] px-3 py-1 text-[11px] font-semibold text-[#7C1835] cursor-pointer"
                >
                  Feature
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange(rev.id, "published")}
                  className="rounded-full border border-[#362019]/15 px-3 py-1 text-[11px] font-semibold text-[#362019] cursor-pointer"
                >
                  Publish
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={replyDrafts[rev.id] ?? ""}
                  onChange={(e) =>
                    setReplyDrafts((prev) => ({
                      ...prev,
                      [rev.id]: e.target.value,
                    }))
                  }
                  placeholder="Write a warm owner reply..."
                  className="flex-1 rounded-full border border-[#362019]/15 bg-white px-3.5 py-1.5 text-xs"
                />
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => handleReplySubmit(rev.id)}
                >
                  <Send className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
