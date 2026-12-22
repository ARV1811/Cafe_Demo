"use client";

import React, { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  FolderPlus,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { MenuCategory } from "@/types";
import { categoryService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { Badge, Button, EmptyState } from "@/components/ui";
import { ConfirmModal } from "@/components/admin/ConfirmModal";

export default function AdminCategoriesPage() {
  const pushToast = useUIStore((s) => s.pushToast);

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<MenuCategory | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [order, setOrder] = useState("1");
  const [image, setImage] = useState("/images/hero-pizza.jpg");
  const [isEnabled, setIsEnabled] = useState(true);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<MenuCategory | null>(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await categoryService.getCategories(true);
      setCategories(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
    return cafeRepository.subscribe(loadCategories);
  }, [loadCategories]);

  const startCreate = () => {
    setEditing(null);
    setIsCreating(true);
    setName("");
    setDescription("");
    setOrder(String(categories.length));
    setImage("/images/hero-pizza.jpg");
    setIsEnabled(true);
  };

  const startEdit = (cat: MenuCategory) => {
    setIsCreating(false);
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setOrder(String(cat.order));
    setImage(cat.image || "/images/hero-pizza.jpg");
    setIsEnabled(cat.isEnabled);
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImage(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      pushToast({ title: "Category name is required", tone: "warning" });
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await categoryService.updateCategory(editing.id, {
          name: name.trim(),
          description: description.trim(),
          order: Number(order) || 1,
          image,
          isEnabled,
        });
        pushToast({
          title: `Updated "${name.trim()}"`,
          tone: "success",
        });
      } else {
        await categoryService.createCategory({
          name: name.trim(),
          description:
            description.trim() || "Curated house specialties prepared fresh.",
          order: Number(order) || categories.length,
          image,
          isEnabled,
        });
        pushToast({
          title: `Category "${name.trim()}" created`,
          description: "Available now when adding dishes & on the menu.",
          tone: "success",
        });
      }
      setEditing(null);
      setIsCreating(false);
    } catch (err) {
      pushToast({
        title: "Could not save category",
        description: err instanceof Error ? err.message : "Error",
        tone: "warning",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (cat: MenuCategory) => {
    if (cat.id === "all") return;
    await categoryService.updateCategory(cat.id, { isEnabled: !cat.isEnabled });
    pushToast({
      title: `${cat.name} ${!cat.isEnabled ? "Enabled" : "Disabled"}`,
      tone: "success",
    });
  };

  const handleMoveOrder = async (cat: MenuCategory, delta: number) => {
    if (cat.id === "all") return;
    await categoryService.updateCategory(cat.id, {
      order: Math.max(1, cat.order + delta),
    });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await categoryService.deleteCategory(deleteTarget.id);
      pushToast({
        title: `Deleted "${deleteTarget.name}"`,
        tone: "success",
      });
      setDeleteTarget(null);
    } catch (err) {
      pushToast({
        title: "Category in use",
        description:
          err instanceof Error ? err.message : "Cannot delete category.",
        tone: "warning",
      });
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#362019]">
            Dynamic{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Categories
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Create categories like Chef Specials, adjust display order, or pause entire sections.
          </p>
        </div>

        <Button type="button" variant="primary" size="lg" onClick={startCreate}>
          <Plus className="h-4 w-4" />
          Add Category
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Category List */}
        <div className="space-y-3 lg:col-span-7">
          {loading ? (
            <p className="text-sm text-[#6E5248]">Loading categories...</p>
          ) : categories.length === 0 ? (
            <EmptyState
              icon={<FolderPlus className="h-6 w-6" />}
              title="No categories yet"
              description="Add your first menu category to organize dishes."
            />
          ) : (
            categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-4 shadow-card"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#FFF0E5]">
                    <Image
                      src={cat.image || "/images/hero-pizza.jpg"}
                      alt={cat.name}
                      fill
                      unoptimized={(cat.image || "").startsWith("data:")}
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-[#362019]">
                        {cat.name}
                      </h3>
                      <Badge variant={cat.isEnabled ? "burgundy" : "outline"}>
                        {cat.isEnabled ? "Active" : "Hidden"}
                      </Badge>
                      <span className="rounded-full bg-[#FFF0E5] px-2.5 py-0.5 text-[11px] font-semibold text-[#6E5248]">
                        {cat.itemCount ?? 0} dishes
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[#6E5248]">
                      {cat.description}
                    </p>
                  </div>
                </div>

                {cat.id !== "all" && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMoveOrder(cat, -1)}
                      title="Move earlier"
                      className="rounded-full p-2 text-[#6E5248] hover:bg-[#FFF0E5] cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveOrder(cat, 1)}
                      title="Move later"
                      className="rounded-full p-2 text-[#6E5248] hover:bg-[#FFF0E5] cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleEnabled(cat)}
                      className="rounded-full border border-[#362019]/15 px-3 py-1 text-[11px] font-semibold text-[#362019] hover:border-[#7C1835] cursor-pointer"
                    >
                      {cat.isEnabled ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      aria-label={`Edit ${cat.name}`}
                      className="rounded-full p-2 text-[#6E5248] hover:bg-[#FFF0E5] hover:text-[#7C1835] cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cat)}
                      aria-label={`Delete ${cat.name}`}
                      className="rounded-full p-2 text-[#6E5248] hover:bg-[#7C1835]/10 hover:text-[#7C1835] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Create / Edit Panel */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSave}
            className="sticky top-24 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-editorial space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-[#362019]">
              {editing
                ? `Edit "${editing.name}"`
                : isCreating
                  ? "New Menu Category"
                  : "Create or Select a Category"}
            </h2>

            <div>
              <label className="text-xs font-semibold text-[#362019]">
                Category Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Chef Specials"
                className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#362019]">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short subtitle for this category..."
                className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#362019]">
                  Display Order
                </label>
                <input
                  type="number"
                  min={1}
                  value={order}
                  onChange={(e) => setOrder(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={(e) => setIsEnabled(e.target.checked)}
                    className="h-4 w-4 accent-[#7C1835]"
                  />
                  Visible to guests
                </label>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#362019]">
                Category Cover Image
              </label>
              <div className="mt-2 flex items-center gap-3">
                <div className="relative h-16 w-20 overflow-hidden rounded-xl border border-[#362019]/15 bg-[#FFF0E5]">
                  <Image
                    src={image}
                    alt="Category preview"
                    fill
                    unoptimized={image.startsWith("data:")}
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 rounded-full border border-[#7C1835]/25 bg-[#FFF0E5] px-3.5 py-2 text-xs font-semibold text-[#7C1835] cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFile}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={saving}
                className="flex-1"
              >
                {saving
                  ? "Saving..."
                  : editing
                    ? "Save Category"
                    : "Create Category"}
              </Button>
              {(editing || isCreating) && (
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => {
                    setEditing(null);
                    setIsCreating(false);
                    setName("");
                    setDescription("");
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        tone="danger"
        title="Delete Category?"
        description={`Confirm deleting "${deleteTarget?.name}". Categories currently assigned to dishes cannot be deleted until dishes are moved.`}
        confirmLabel="Delete Category"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
