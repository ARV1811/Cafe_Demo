"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  AvailabilityStatus,
  FoodType,
  MenuCategory,
  MenuItem,
} from "@/types";
import { categoryService, menuService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useDebounce } from "@/hooks";
import { useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";
import {
  Badge,
  Button,
  EmptyState,
  SkeletonCard,
  VegIndicator,
} from "@/components/ui";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 8;

export default function AdminMenuManagementPage() {
  const pushToast = useUIStore((s) => s.pushToast);

  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [foodTypeFilter, setFoodTypeFilter] = useState<FoodType | "all">("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<
    AvailabilityStatus | "all"
  >("all");
  const [sortBy, setSortBy] = useState<
    "newest" | "price_asc" | "price_desc" | "popular" | "name"
  >("newest");
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);
  const [viewTarget, setViewTarget] = useState<MenuItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const hasLoadedRef = useRef(false);
  const debouncedSearch = useDebounce(search, 120);

  const loadData = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setLoading(true);
    }
    try {
      const [menuRes, catRes] = await Promise.all([
        menuService.getMenu({
          category: categoryFilter,
          search: debouncedSearch,
          foodType: foodTypeFilter,
          availabilityStatus: availabilityFilter,
          includeDrafts: true,
          includeDisabledCategories: true,
          sortBy,
        }),
        categoryService.getCategories(true),
      ]);
      setItems(menuRes.data);
      setCategories(catRes.data);
      hasLoadedRef.current = true;
    } finally {
      setLoading(false);
    }
  }, [
    categoryFilter,
    debouncedSearch,
    foodTypeFilter,
    availabilityFilter,
    sortBy,
  ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    return cafeRepository.subscribe(() => {
      loadData();
    });
  }, [loadData]);

  useEffect(() => {
    setPage(1);
  }, [categoryFilter, debouncedSearch, foodTypeFilter, availabilityFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const paginatedItems = useMemo(
    () => items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [items, page]
  );

  const handleAvailabilityChange = async (
    item: MenuItem,
    status: AvailabilityStatus
  ) => {
    setBusyId(item.id);
    try {
      await menuService.updateAvailability(item.id, status);
      pushToast({
        title: `${item.name} updated`,
        description: `Status set to ${status.replace(/_/g, " ")}. Live menu synced.`,
        tone: "success",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePublish = async (item: MenuItem) => {
    const nextStatus =
      item.publishStatus === "published" ? "draft" : "published";
    setBusyId(item.id);
    try {
      await menuService.publishMenuItem(item.id, nextStatus);
      pushToast({
        title:
          nextStatus === "published"
            ? `${item.name} Published`
            : `${item.name} Moved to Draft`,
        tone: "success",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (item: MenuItem) => {
    setBusyId(item.id);
    try {
      await menuService.createMenuItem({
        ...item,
        sku: `${item.sku}-COPY`,
        name: `${item.name} (Copy)`,
        publishStatus: "draft",
      });
      pushToast({
        title: "Dish Duplicated",
        description: "Saved as a draft copy ready to edit.",
        tone: "success",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await menuService.deleteMenuItem(deleteTarget.id);
      pushToast({
        title: "Dish Deleted",
        description: `${deleteTarget.name} was removed from the menu.`,
        tone: "success",
      });
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#362019]">
            Menu{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Management
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Create dishes, upload images, adjust prices, and toggle live stock in one click.
          </p>
        </div>

        <Link href="/admin/menu/new">
          <Button variant="primary" size="lg">
            <Plus className="h-4 w-4" />
            Add New Dish
          </Button>
        </Link>
      </div>

      {/* Filters Toolbar */}
      <div className="grid gap-3 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-4 shadow-card sm:grid-cols-2 lg:grid-cols-12">
        <div className="relative lg:col-span-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5248]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dish name, SKU, ingredient..."
            className="w-full rounded-full border border-[#362019]/15 bg-[#FFF0E5]/55 py-2 pl-10 pr-8 text-xs text-[#362019] focus:border-[#7C1835] focus:bg-white focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E5248] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="rounded-full border border-[#362019]/15 bg-white px-3.5 py-2 text-xs font-medium text-[#362019] lg:col-span-2"
        >
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={foodTypeFilter}
          onChange={(e) => setFoodTypeFilter(e.target.value as FoodType | "all")}
          aria-label="Filter by food type"
          className="rounded-full border border-[#362019]/15 bg-white px-3.5 py-2 text-xs font-medium text-[#362019] lg:col-span-2"
        >
          <option value="all">All Food Types</option>
          <option value="veg">Vegetarian</option>
          <option value="non_veg">Non-Vegetarian</option>
          <option value="vegan">Vegan</option>
        </select>

        <select
          value={availabilityFilter}
          onChange={(e) =>
            setAvailabilityFilter(e.target.value as AvailabilityStatus | "all")
          }
          aria-label="Filter by availability"
          className="rounded-full border border-[#362019]/15 bg-white px-3.5 py-2 text-xs font-medium text-[#362019] lg:col-span-2"
        >
          <option value="all">All Availability</option>
          <option value="available">Available</option>
          <option value="out_of_stock">Out of Stock</option>
          <option value="temporarily_unavailable">Paused</option>
          <option value="scheduled">Scheduled</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) =>
            setSortBy(
              e.target.value as
                | "newest"
                | "price_asc"
                | "price_desc"
                | "popular"
                | "name"
            )
          }
          aria-label="Sort menu items"
          className="rounded-full border border-[#362019]/15 bg-white px-3.5 py-2 text-xs font-medium text-[#362019] lg:col-span-2"
        >
          <option value="newest">Sort: Recently Updated</option>
          <option value="name">Sort: Name (A–Z)</option>
          <option value="price_asc">Sort: Price Low–High</option>
          <option value="price_desc">Sort: Price High–Low</option>
          <option value="popular">Sort: Most Popular</option>
        </select>
      </div>

      {/* Menu Table / Responsive Cards */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : paginatedItems.length === 0 ? (
        <EmptyState
          title="No dishes match your filters"
          description="Try resetting filters or add a brand new dish to your Brew & Bite menu."
          actionLabel="Add New Dish"
          onAction={() => {
            window.location.href = "/admin/menu/new";
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#362019]/10 bg-[#FFF0E5]/70 text-[11px] font-semibold uppercase tracking-wider text-[#6E5248]">
                  <th className="px-5 py-3.5">Dish</th>
                  <th className="px-3 py-3.5">Category</th>
                  <th className="px-3 py-3.5">Price</th>
                  <th className="px-3 py-3.5">Prep</th>
                  <th className="px-3 py-3.5">Availability</th>
                  <th className="px-3 py-3.5">Status</th>
                  <th className="px-3 py-3.5">Created</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#362019]/8">
                {paginatedItems.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-[#FFF0E5]/35"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#FFF0E5]">
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            unoptimized={item.image.startsWith("data:")}
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <VegIndicator isVeg={item.isVeg} />
                            <p className="truncate max-w-[210px] font-bold text-[#362019]">
                              {item.name}
                            </p>
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#6E5248]">
                            <span className="font-mono">{item.sku}</span>
                            {item.isBestseller && (
                              <span className="rounded-full bg-[#7C1835]/10 px-2 py-0.5 text-[10px] font-semibold text-[#7C1835]">
                                Bestseller
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 capitalize text-xs font-medium text-[#362019]">
                      {item.category}
                    </td>

                    <td className="px-3 py-3.5 font-bold text-[#7C1835]">
                      {formatPrice(item.price)}
                    </td>

                    <td className="px-3 py-3.5 text-xs text-[#6E5248]">
                      {item.prepTimeMinutes}m
                    </td>

                    <td className="px-3 py-3.5">
                      <select
                        value={item.availabilityStatus}
                        disabled={busyId === item.id}
                        onChange={(e) =>
                          handleAvailabilityChange(
                            item,
                            e.target.value as AvailabilityStatus
                          )
                        }
                        aria-label={`Availability for ${item.name}`}
                        className={cn(
                          "rounded-full border px-3 py-1 text-[11px] font-semibold focus:outline-none cursor-pointer",
                          item.availabilityStatus === "available"
                            ? "border-emerald-700/25 bg-emerald-50 text-emerald-900"
                            : "border-[#7C1835]/25 bg-[#FFF0E5] text-[#7C1835]"
                        )}
                      >
                        <option value="available">Available</option>
                        <option value="out_of_stock">Out of Stock</option>
                        <option value="temporarily_unavailable">Paused</option>
                        <option value="scheduled">Scheduled</option>
                      </select>
                    </td>

                    <td className="px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(item)}
                        disabled={busyId === item.id}
                        className="cursor-pointer"
                        title="Click to toggle Published / Draft"
                      >
                        <Badge
                          variant={
                            item.publishStatus === "published"
                              ? "burgundy"
                              : "outline"
                          }
                        >
                          {item.publishStatus === "published"
                            ? "Published"
                            : "Draft"}
                        </Badge>
                      </button>
                    </td>

                    <td className="px-3 py-3.5 text-xs text-[#6E5248]">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewTarget(item)}
                          title="Quick Preview"
                          aria-label={`View ${item.name}`}
                          className="rounded-full p-2 text-[#6E5248] hover:bg-[#FFF0E5] hover:text-[#362019] cursor-pointer"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <Link
                          href={`/admin/menu/${item.id}/edit`}
                          title="Edit Dish"
                          aria-label={`Edit ${item.name}`}
                          className="rounded-full p-2 text-[#6E5248] hover:bg-[#FFF0E5] hover:text-[#7C1835]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(item)}
                          disabled={busyId === item.id}
                          title="Duplicate as Draft"
                          aria-label={`Duplicate ${item.name}`}
                          className="rounded-full p-2 text-[#6E5248] hover:bg-[#FFF0E5] hover:text-[#362019] cursor-pointer"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          title="Delete Dish"
                          aria-label={`Delete ${item.name}`}
                          className="rounded-full p-2 text-[#6E5248] hover:bg-[#7C1835]/10 hover:text-[#7C1835] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#362019]/10 px-5 py-3.5 text-xs text-[#6E5248]">
            <span>
              Showing {(page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, items.length)} of {items.length} dishes
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="font-semibold text-[#362019]">
                Page {page} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Quick View Modal */}
      {viewTarget && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#362019]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] shadow-editorial">
            <div className="relative h-56 w-full bg-[#FFF0E5]">
              <Image
                src={viewTarget.image}
                alt={viewTarget.name}
                fill
                unoptimized={viewTarget.image.startsWith("data:")}
                sizes="512px"
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                className="absolute right-3 top-3 rounded-full bg-[#FFFBF7]/90 p-2 text-[#362019] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-[#6E5248]">
                  {viewTarget.sku} • {viewTarget.category}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {viewTarget.availabilityStatus.replace(/_/g, " ")}
                </span>
              </div>
              <h3 className="font-display text-2xl font-bold text-[#362019]">
                {viewTarget.name}
              </h3>
              <p className="text-sm text-[#6E5248]">
                {viewTarget.longDescription || viewTarget.description}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {viewTarget.ingredients.map((ing) => (
                  <span
                    key={ing}
                    className="rounded-full bg-[#FFF0E5] px-2.5 py-1 text-[11px] text-[#362019]"
                  >
                    {ing}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-[#362019]/10">
                <span className="font-display text-xl font-bold text-[#7C1835]">
                  {formatPrice(viewTarget.price)}
                </span>
                <Link href={`/admin/menu/${viewTarget.id}/edit`}>
                  <Button variant="primary" size="sm">
                    Edit Dish
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        tone="danger"
        title="Delete Dish Permanently?"
        description={`Are you sure you want to remove "${deleteTarget?.name}"? It will also disappear from the customer-facing menu immediately.`}
        confirmLabel="Delete Dish"
        loading={Boolean(deleteTarget && busyId === deleteTarget.id)}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
