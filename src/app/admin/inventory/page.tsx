"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  FileSpreadsheet,
  Minus,
  Package,
  Plus,
  Trash2,
  Truck,
} from "lucide-react";
import { Ingredient, PurchaseOrder, Supplier } from "@/types";
import { inventoryService } from "@/services";
import { cafeRepository } from "@/repositories/cafeRepository";
import { useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";
import { Badge, Button } from "@/components/ui";
import { cn } from "@/lib/utils";

type InventoryTab = "ingredients" | "stock" | "suppliers" | "po";

function InventoryContent() {
  const searchParams = useSearchParams();
  const queryTab = searchParams.get("tab") as InventoryTab | null;
  const pushToast = useUIStore((s) => s.pushToast);

  const [tab, setTab] = useState<InventoryTab>(queryTab || "ingredients");
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [pos, setPos] = useState<PurchaseOrder[]>([]);

  // New Ingredient form
  const [ingName, setIngName] = useState("");
  const [ingCat, setIngCat] = useState<Ingredient["category"]>("Dairy & Cheese");
  const [ingUnit, setIngUnit] = useState<Ingredient["unit"]>("kg");
  const [ingStock, setIngStock] = useState("10");
  const [ingMin, setIngMin] = useState("5");
  const [ingCost, setIngCost] = useState("350");

  // New Supplier form
  const [supName, setSupName] = useState("");
  const [supPerson, setSupPerson] = useState("");
  const [supPhone, setSupPhone] = useState("");
  const [supEmail, setSupEmail] = useState("");

  // New PO form
  const [poSupplierId, setPoSupplierId] = useState("");
  const [poIngredientId, setPoIngredientId] = useState("");
  const [poQty, setPoQty] = useState("10");

  useEffect(() => {
    if (queryTab && ["ingredients", "stock", "suppliers", "po"].includes(queryTab)) {
      setTab(queryTab);
    }
  }, [queryTab]);

  const loadData = useCallback(async () => {
    const res = await inventoryService.getInventorySnapshot();
    setIngredients(res.data.ingredients);
    setSuppliers(res.data.suppliers);
    setPos(res.data.purchaseOrders);
    setPoSupplierId((prev) => prev || res.data.suppliers[0]?.id || "");
    setPoIngredientId((prev) => prev || res.data.ingredients[0]?.id || "");
  }, []);

  useEffect(() => {
    loadData();
    return cafeRepository.subscribe(loadData);
  }, [loadData]);

  const lowStock = ingredients.filter((i) => i.currentStock <= i.minStockLevel);

  const handleAddIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ingName.trim()) return;
    await inventoryService.addIngredient({
      name: ingName.trim(),
      category: ingCat,
      unit: ingUnit,
      currentStock: Number(ingStock) || 0,
      minStockLevel: Number(ingMin) || 2,
      costPerUnit: Number(ingCost) || 100,
      supplierId: suppliers[0]?.id,
      supplierName: suppliers[0]?.name,
    });
    setIngName("");
    pushToast({ title: "Ingredient added", tone: "success" });
  };

  const handleAdjustStock = async (
    ing: Ingredient,
    delta: number,
    isWastage = false
  ) => {
    await inventoryService.adjustStock(
      ing.id,
      delta,
      isWastage ? Math.abs(delta) : 0
    );
    pushToast({
      title: isWastage
        ? `Logged ${Math.abs(delta)} ${ing.unit} wastage for ${ing.name}`
        : `Updated ${ing.name} stock`,
      tone: isWastage ? "warning" : "success",
    });
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim() || !supPhone.trim()) return;
    await inventoryService.addSupplier({
      name: supName.trim(),
      contactPerson: supPerson.trim() || "Account Manager",
      phone: supPhone.trim(),
      email: supEmail.trim() || "orders@supplier.in",
      category: "Cafe Supplies",
      paymentTerms: "Net 15 Days",
    });
    setSupName("");
    setSupPerson("");
    setSupPhone("");
    setSupEmail("");
    pushToast({ title: "Supplier added", tone: "success" });
  };

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === poSupplierId);
    const ing = ingredients.find((i) => i.id === poIngredientId);
    const qty = Math.max(1, Number(poQty) || 1);
    if (!sup || !ing) return;

    await inventoryService.createPurchaseOrder({
      supplierId: sup.id,
      supplierName: sup.name,
      items: [
        {
          ingredientId: ing.id,
          ingredientName: ing.name,
          quantity: qty,
          unit: ing.unit,
          unitCost: ing.costPerUnit,
        },
      ],
      totalCost: qty * ing.costPerUnit,
      expectedDate: new Date().toISOString().slice(0, 10),
    });
    pushToast({ title: "Purchase Order created", tone: "success" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#362019]">
            Inventory &amp;{" "}
            <span className="font-script font-normal text-[#7C1835]">
              Stock Control
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#6E5248]">
            Manage kitchen ingredients, minimum stock alerts, wastage, suppliers, and purchase orders.
          </p>
        </div>

        {lowStock.length > 0 && (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#7C1835]/30 bg-[#FFF0E5] px-4 py-2 text-xs font-bold text-[#7C1835]">
            <AlertTriangle className="h-4 w-4" />
            {lowStock.length} Ingredient(s) Below Minimum Stock
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "ingredients" as const, label: "Ingredients", icon: Package },
          { id: "stock" as const, label: "Stock & Wastage", icon: Boxes },
          { id: "suppliers" as const, label: "Suppliers", icon: Truck },
          { id: "po" as const, label: "Purchase Orders", icon: FileSpreadsheet },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer",
                tab === item.id
                  ? "bg-[#7C1835] text-white shadow-burgundy"
                  : "border border-[#362019]/12 bg-[#FFFBF7] text-[#362019]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Ingredients & Stock Management */}
      {(tab === "ingredients" || tab === "stock") && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {ingredients.map((ing) => {
              const isLow = ing.currentStock <= ing.minStockLevel;
              return (
                <div
                  key={ing.id}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-4 shadow-card",
                    isLow
                      ? "border-[#7C1835]/35 bg-[#FFF0E5]/85"
                      : "border-[#362019]/10 bg-[#FFFBF7]"
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-lg font-bold text-[#362019]">
                        {ing.name}
                      </span>
                      <Badge variant={isLow ? "burgundy" : "cream"}>
                        {isLow ? "Low Stock" : ing.category}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#6E5248]">
                      In Stock:{" "}
                      <strong className="text-[#362019]">
                        {ing.currentStock} {ing.unit}
                      </strong>{" "}
                      • Min: {ing.minStockLevel} {ing.unit} • Cost:{" "}
                      {formatPrice(ing.costPerUnit)}/{ing.unit} • Wastage:{" "}
                      {ing.wastageLogged} {ing.unit}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAdjustStock(ing, -1)}
                      className="rounded-full border border-[#362019]/15 bg-white p-1.5 text-[#362019] hover:border-[#7C1835] cursor-pointer"
                      title="Use 1 unit"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustStock(ing, 1)}
                      className="rounded-full border border-[#362019]/15 bg-white p-1.5 text-[#362019] hover:border-[#7C1835] cursor-pointer"
                      title="Add 1 unit"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleAdjustStock(ing, 5)}
                    >
                      +5 {ing.unit}
                    </Button>
                    <button
                      type="button"
                      onClick={() => handleAdjustStock(ing, -1, true)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#7C1835]/25 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#7C1835] hover:bg-[#7C1835] hover:text-white cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Log Wastage
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddIngredient}
            className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-editorial space-y-4 lg:col-span-4 h-fit"
          >
            <h2 className="font-display text-xl font-bold text-[#362019]">
              Add Ingredient
            </h2>
            <div>
              <label className="text-xs font-semibold">Ingredient Name *</label>
              <input
                type="text"
                value={ingName}
                onChange={(e) => setIngName(e.target.value)}
                placeholder="e.g. Black Truffle Oil"
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold">Category</label>
                <select
                  value={ingCat}
                  onChange={(e) =>
                    setIngCat(e.target.value as Ingredient["category"])
                  }
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
                >
                  <option value="Dairy & Cheese">Dairy &amp; Cheese</option>
                  <option value="Produce">Produce</option>
                  <option value="Bakery & Dough">Bakery &amp; Dough</option>
                  <option value="Beverage & Coffee">Beverage &amp; Coffee</option>
                  <option value="Dry Goods">Dry Goods</option>
                  <option value="Proteins">Proteins</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Unit</label>
                <select
                  value={ingUnit}
                  onChange={(e) => setIngUnit(e.target.value as Ingredient["unit"])}
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
                >
                  <option value="kg">kg</option>
                  <option value="g">g</option>
                  <option value="L">L</option>
                  <option value="ml">ml</option>
                  <option value="pcs">pcs</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-semibold">Stock</label>
                <input
                  type="number"
                  value={ingStock}
                  onChange={(e) => setIngStock(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Min</label>
                <input
                  type="number"
                  value={ingMin}
                  onChange={(e) => setIngMin(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Cost ₹</label>
                <input
                  type="number"
                  value={ingCost}
                  onChange={(e) => setIngCost(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
            <Button type="submit" variant="primary" size="md" className="w-full">
              <Plus className="h-4 w-4" />
              Save Ingredient
            </Button>
          </form>
        </div>
      )}

      {/* Suppliers */}
      {tab === "suppliers" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {suppliers.map((sup) => (
              <div
                key={sup.id}
                className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#362019]">
                      {sup.name}
                    </h3>
                    <p className="text-xs text-[#6E5248]">
                      {sup.contactPerson} • {sup.category}
                    </p>
                  </div>
                  <Badge variant="cream">{sup.paymentTerms}</Badge>
                </div>
                <p className="text-xs text-[#362019]">
                  {sup.phone} • {sup.email}
                </p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddSupplier}
            className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-editorial space-y-3 lg:col-span-4 h-fit"
          >
            <h2 className="font-display text-xl font-bold text-[#362019]">
              Add Supplier
            </h2>
            <input
              type="text"
              value={supName}
              onChange={(e) => setSupName(e.target.value)}
              placeholder="Supplier Company *"
              className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              value={supPerson}
              onChange={(e) => setSupPerson(e.target.value)}
              placeholder="Contact Person"
              className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
            <input
              type="tel"
              value={supPhone}
              onChange={(e) => setSupPhone(e.target.value)}
              placeholder="Phone *"
              className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
            <input
              type="email"
              value={supEmail}
              onChange={(e) => setSupEmail(e.target.value)}
              placeholder="Email"
              className="w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
            />
            <Button type="submit" variant="primary" size="md" className="w-full">
              <Plus className="h-4 w-4" />
              Add Supplier
            </Button>
          </form>
        </div>
      )}

      {/* Purchase Orders */}
      {tab === "po" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {pos.map((po) => (
              <div
                key={po.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-5 shadow-card"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg font-bold text-[#362019]">
                      {po.poNumber}
                    </span>
                    <Badge
                      variant={
                        po.status === "received"
                          ? "cream"
                          : po.status === "ordered"
                            ? "golden"
                            : "outline"
                      }
                    >
                      {po.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#6E5248]">
                    {po.supplierName} •{" "}
                    {po.items
                      .map((it) => `${it.quantity} ${it.unit} ${it.ingredientName}`)
                      .join(", ")}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#7C1835]">
                    {formatPrice(po.totalCost)}
                  </span>
                  {po.status === "ordered" && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={async () => {
                        await inventoryService.updatePurchaseOrderStatus(
                          po.id,
                          "received"
                        );
                        pushToast({
                          title: `${po.poNumber} Received & Stock Updated`,
                          tone: "success",
                        });
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Received
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreatePo}
            className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-editorial space-y-4 lg:col-span-4 h-fit"
          >
            <h2 className="font-display text-xl font-bold text-[#362019]">
              Create Purchase Order
            </h2>
            <div>
              <label className="text-xs font-semibold">Supplier</label>
              <select
                value={poSupplierId}
                onChange={(e) => setPoSupplierId(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold">Ingredient</label>
              <select
                value={poIngredientId}
                onChange={(e) => setPoIngredientId(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-xs"
              >
                {ingredients.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({formatPrice(i.costPerUnit)}/{i.unit})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold">Quantity</label>
              <input
                type="number"
                min={1}
                value={poQty}
                onChange={(e) => setPoQty(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2 text-sm"
              />
            </div>
            <Button type="submit" variant="primary" size="md" className="w-full">
              <Plus className="h-4 w-4" />
              Issue Purchase Order
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AdminInventoryPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-[#6E5248]">Loading inventory...</div>
      }
    >
      <InventoryContent />
    </Suspense>
  );
}
