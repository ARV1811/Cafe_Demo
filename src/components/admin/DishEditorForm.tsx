"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Flame,
  ImagePlus,
  Plus,
  Save,
  Send,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import {
  AvailabilityStatus,
  CreateMenuItemInput,
  CustomizationGroup,
  FoodType,
  MenuCategory,
  MenuItem,
  MenuItemSize,
  PublishStatus,
} from "@/types";
import { categoryService, menuService } from "@/services";
import { useUIStore } from "@/store";
import { formatPrice } from "@/lib/formatters";
import { Badge, Button, VegIndicator } from "@/components/ui";
import { ConfirmModal } from "@/components/admin/ConfirmModal";
import { cn } from "@/lib/utils";

const PRESET_FOOD_IMAGES = [
  { label: "Burrata Pizza", url: "/images/hero-pizza.jpg" },
  { label: "Pepperoni Pizza", url: "/images/pizza-pepperoni.jpg" },
  { label: "Truffle White Pizza", url: "/images/pizza-truffle.jpg" },
  { label: "Pomodoro Pasta", url: "/images/hero-pasta.jpg" },
  { label: "Pesto Gnocchi", url: "/images/pasta-pesto.jpg" },
  { label: "Brioche Burger", url: "/images/hero-burger.jpg" },
  { label: "Signature Drinks", url: "/images/drinks-showcase.jpg" },
  { label: "Matcha & Flat White", url: "/images/drinks-matcha.jpg" },
  { label: "Tiramisu", url: "/images/hero-dessert.jpg" },
  { label: "Basque Cheesecake", url: "/images/dessert-cheesecake.jpg" },
  { label: "Artisan Snacks", url: "/images/snacks-platter.jpg" },
];

const WIZARD_STEPS = [
  { num: 1, title: "Basic Info", short: "Details" },
  { num: 2, title: "Food Image", short: "Photo" },
  { num: 3, title: "Category", short: "Category" },
  { num: 4, title: "Pricing", short: "Price" },
  { num: 5, title: "Sizes & Add-ons", short: "Sizes" },
  { num: 6, title: "Ingredients & Allergens", short: "Ingredients" },
  { num: 7, title: "Prep Time & Stock", short: "Prep Time" },
  { num: 8, title: "Preview Menu", short: "Preview" },
  { num: 9, title: "Save or Publish", short: "Publish" },
] as const;

interface DishEditorFormProps {
  mode: "create" | "edit";
  initialDish?: MenuItem;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function DishEditorForm({ mode, initialDish }: DishEditorFormProps) {
  const router = useRouter();
  const pushToast = useUIStore((s) => s.pushToast);

  const [step, setStep] = useState<number>(1);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Step 1: Basic Details
  const [name, setName] = useState(initialDish?.name ?? "");
  const [shortDesc, setShortDesc] = useState(initialDish?.description ?? "");
  const [fullDesc, setFullDesc] = useState(initialDish?.longDescription ?? "");
  const [sku, setSku] = useState(
    initialDish?.sku ?? `BB-${Math.floor(100 + Math.random() * 899)}`
  );
  const [foodType, setFoodType] = useState<FoodType>(
    initialDish?.foodType ?? "veg"
  );
  const [isBestseller, setIsBestseller] = useState(
    Boolean(initialDish?.isBestseller)
  );
  const [isPopular, setIsPopular] = useState(Boolean(initialDish?.isPopular));
  const [isChefSpecial, setIsChefSpecial] = useState(
    Boolean(initialDish?.isChefSpecial)
  );

  // Step 2: Images
  const [mainImage, setMainImage] = useState(
    initialDish?.image ?? "/images/hero-pizza.jpg"
  );
  const [galleryImages, setGalleryImages] = useState<string[]>(
    initialDish?.galleryImages ?? []
  );

  // Step 3: Category
  const [category, setCategory] = useState(initialDish?.category ?? "pizza");
  const [subcategory, setSubcategory] = useState(
    initialDish?.subcategory ?? "Signature Classics"
  );

  // Step 4: Pricing
  const [price, setPrice] = useState(
    initialDish ? String(initialDish.price) : "449"
  );
  const [originalPrice, setOriginalPrice] = useState(
    initialDish?.originalPrice ? String(initialDish.originalPrice) : ""
  );
  const [taxRate, setTaxRate] = useState(String(initialDish?.taxRate ?? 5));

  // Step 5: Sizes & Customizations
  const [enableSizes, setEnableSizes] = useState(
    Boolean(initialDish?.sizes && initialDish.sizes.length > 0)
  );
  const [sizes, setSizes] = useState<MenuItemSize[]>(
    initialDish?.sizes?.length
      ? initialDish.sizes
      : [
          { id: "small", label: "Small", priceDelta: -50 },
          { id: "medium", label: "Medium (Standard)", priceDelta: 0 },
          { id: "large", label: "Large", priceDelta: 140 },
        ]
  );
  const [customizationGroups, setCustomizationGroups] = useState<
    CustomizationGroup[]
  >(initialDish?.customizationGroups ?? []);

  // Step 6: Ingredients & Allergens
  const [ingredientsText, setIngredientsText] = useState(
    initialDish?.ingredients.join(", ") ??
      "48h Sourdough, San Marzano Tomato, Fresh Basil"
  );
  const [allergensText, setAllergensText] = useState(
    initialDish?.allergens?.join(", ") ?? "Gluten, Dairy"
  );
  const [calories, setCalories] = useState(
    String(initialDish?.nutrition?.calories ?? 540)
  );
  const [spiceLevel, setSpiceLevel] = useState<"mild" | "medium" | "spicy">(
    initialDish?.spiceLevel ?? "mild"
  );
  const [dietaryText, setDietaryText] = useState(
    initialDish?.dietaryInfo?.join(", ") ?? "Freshly Made"
  );

  // Step 7: Preparation Time & Availability
  const [prepTime, setPrepTime] = useState(
    String(initialDish?.prepTimeMinutes ?? 12)
  );
  const [availabilityStatus, setAvailabilityStatus] =
    useState<AvailabilityStatus>(
      initialDish?.availabilityStatus ?? "available"
    );
  const [scheduledWindow, setScheduledWindow] = useState(
    initialDish?.scheduledWindow ?? "11:00 AM – 3:00 PM"
  );

  useEffect(() => {
    categoryService.getCategories(true).then((res) => {
      setCategories(res.data.filter((c) => c.id !== "all"));
    });
  }, []);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const markDirty = () => {
    if (!dirty) setDirty(true);
  };

  const handleMainImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    setMainImage(dataUrl);
    markDirty();
  };

  const handleGalleryUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const dataUrls = await Promise.all(files.map(readFileAsDataUrl));
    setGalleryImages((prev) => [...prev, ...dataUrls]);
    markDirty();
  };

  const addCustomizationGroup = (presetName?: string) => {
    const id = `grp_${Date.now().toString(36)}`;
    const newGroup: CustomizationGroup = {
      id,
      name: presetName || "Extra Toppings",
      required: false,
      minSelection: 0,
      maxSelection: 3,
      options: [
        { id: `${id}_opt1`, label: "Extra Mozzarella", additionalPrice: 60 },
        { id: `${id}_opt2`, label: "Roasted Garlic", additionalPrice: 35 },
      ],
    };
    setCustomizationGroups((prev) => [...prev, newGroup]);
    markDirty();
  };

  const updateGroup = (
    groupId: string,
    patch: Partial<CustomizationGroup>
  ) => {
    setCustomizationGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, ...patch } : g))
    );
    markDirty();
  };

  const removeGroup = (groupId: string) => {
    setCustomizationGroups((prev) => prev.filter((g) => g.id !== groupId));
    markDirty();
  };

  const addGroupOption = (groupId: string) => {
    setCustomizationGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          options: [
            ...g.options,
            {
              id: `opt_${Date.now().toString(36)}`,
              label: "New Option",
              additionalPrice: 40,
            },
          ],
        };
      })
    );
    markDirty();
  };

  const updateGroupOption = (
    groupId: string,
    optId: string,
    patch: { label?: string; additionalPrice?: number }
  ) => {
    setCustomizationGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          options: g.options.map((o) =>
            o.id === optId ? { ...o, ...patch } : o
          ),
        };
      })
    );
    markDirty();
  };

  const removeGroupOption = (groupId: string, optId: string) => {
    setCustomizationGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        return { ...g, options: g.options.filter((o) => o.id !== optId) };
      })
    );
    markDirty();
  };

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};
    if (targetStep === 1) {
      if (!name.trim()) nextErrors.name = "Dish name is required.";
      if (!shortDesc.trim() || shortDesc.trim().length < 8) {
        nextErrors.shortDesc =
          "Provide a short description (at least 8 characters).";
      }
    }
    if (targetStep === 2 && !mainImage.trim()) {
      nextErrors.mainImage = "Please upload or select a main dish image.";
    }
    if (targetStep === 3 && !category.trim()) {
      nextErrors.category = "Select a category.";
    }
    if (targetStep === 4) {
      const numPrice = Number(price);
      if (Number.isNaN(numPrice) || numPrice <= 0) {
        nextErrors.price = "Enter a valid selling price greater than 0.";
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateAll = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = "Dish name is required.";
    if (!shortDesc.trim() || shortDesc.trim().length < 8) {
      nextErrors.shortDesc = "Provide a short description (at least 8 chars).";
    }
    const numPrice = Number(price);
    if (Number.isNaN(numPrice) || numPrice <= 0) {
      nextErrors.price = "Enter a valid selling price greater than 0.";
    }
    if (!category.trim()) nextErrors.category = "Select a category.";
    if (!mainImage.trim()) {
      nextErrors.mainImage = "Please upload or select a main dish image.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name || nextErrors.shortDesc) setStep(1);
      else if (nextErrors.mainImage) setStep(2);
      else if (nextErrors.category) setStep(3);
      else if (nextErrors.price) setStep(4);
      return false;
    }
    return true;
  };

  const buildPayload = (targetPublish: PublishStatus): CreateMenuItemInput => {
    const parsedPrice = Number(Number(price).toFixed(2));
    const parsedOriginal = originalPrice
      ? Number(Number(originalPrice).toFixed(2))
      : undefined;

    const ingredients = ingredientsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const allergens = allergensText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const dietaryInfo = dietaryText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    return {
      sku: sku.trim() || `BB-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      category,
      subcategory: subcategory.trim() || undefined,
      description: shortDesc.trim(),
      longDescription: fullDesc.trim() || shortDesc.trim(),
      price: parsedPrice,
      originalPrice: parsedOriginal,
      taxRate: Number(taxRate) || 5,
      image: mainImage,
      galleryImages: galleryImages.length ? galleryImages : [mainImage],
      isVeg: foodType === "veg" || foodType === "vegan",
      foodType,
      isPopular,
      isBestseller,
      isChefSpecial,
      isNew: mode === "create",
      prepTimeMinutes: Math.max(1, Number(prepTime) || 10),
      spiceLevel,
      ingredients: ingredients.length ? ingredients : ["House Signature Blend"],
      allergens,
      dietaryInfo,
      sizes: enableSizes ? sizes : undefined,
      customizationGroups,
      addons: customizationGroups.flatMap((grp) =>
        grp.options.map((opt) => ({
          id: opt.id,
          label: `${grp.name}: ${opt.label}`,
          price: opt.additionalPrice,
        }))
      ),
      nutrition: {
        calories: Math.max(10, Number(calories) || 450),
        protein: "18g",
        carbs: "46g",
        fat: "20g",
      },
      availabilityStatus,
      publishStatus: targetPublish,
      scheduledWindow:
        availabilityStatus === "scheduled" ? scheduledWindow : undefined,
    };
  };

  const handleSave = async (targetPublish: PublishStatus) => {
    if (!validateAll()) {
      pushToast({
        title: "Please complete required fields",
        description: "Name, description, price, category, and image are required.",
        tone: "warning",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload(targetPublish);
      if (mode === "edit" && initialDish) {
        await menuService.updateMenuItem(initialDish.id, payload);
        pushToast({
          title:
            targetPublish === "published"
              ? "Dish Updated & Published"
              : "Saved as Draft",
          description: `${payload.name} is synced with the customer menu.`,
          tone: "success",
        });
      } else {
        await menuService.createMenuItem(payload);
        pushToast({
          title:
            targetPublish === "published"
              ? "New Dish Published!"
              : "Dish Saved as Draft",
          description:
            targetPublish === "published"
              ? `${payload.name} is now live on the customer menu.`
              : `${payload.name} saved privately as a draft.`,
          tone: "success",
        });
      }
      setDirty(false);
      router.push("/admin/menu");
    } catch (err) {
      pushToast({
        title: "Unable to save dish",
        description:
          err instanceof Error ? err.message : "Something went wrong.",
        tone: "warning",
      });
    } finally {
      setSaving(false);
      setShowPublishConfirm(false);
    }
  };

  const handleNextStep = () => {
    if (mode === "create" && !validateStep(step)) return;
    setStep((s) => Math.min(9, s + 1));
  };

  const previewPrice = useMemo(() => Number(price) || 0, [price]);

  const previewCard = (
    <div className="overflow-hidden rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] shadow-editorial">
      <div className="relative aspect-[4/3] w-full bg-[#FFF0E5]">
        {mainImage ? (
          <Image
            src={mainImage}
            alt={name || "Preview"}
            fill
            unoptimized={mainImage.startsWith("data:")}
            sizes="360px"
            className="object-cover"
          />
        ) : null}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {availabilityStatus !== "available" ? (
            <Badge
              variant="outline"
              className="bg-[#362019] text-white border-none"
            >
              {availabilityStatus.replace(/_/g, " ")}
            </Badge>
          ) : (
            <>
              {isBestseller && <Badge variant="burgundy">Bestseller</Badge>}
              {isChefSpecial && <Badge variant="peach">Chef Special</Badge>}
              {isPopular && !isBestseller && (
                <Badge variant="golden">Popular</Badge>
              )}
            </>
          )}
        </div>
        <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#FFFBF7]/95 px-2.5 py-1 text-xs font-semibold">
          <Star className="h-3 w-3 fill-[#F6D398] text-[#D99B38]" />
          5.0
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-center justify-between">
          <VegIndicator
            isVeg={foodType === "veg" || foodType === "vegan"}
            showLabel
          />
          <span className="inline-flex items-center gap-1 text-xs text-[#6E5248]">
            <Clock className="h-3 w-3 text-[#7C1835]" />
            {prepTime || 12} min
          </span>
        </div>
        <h3 className="mt-2 font-display text-lg font-bold text-[#362019]">
          {name || "Your Dish Name"}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs text-[#6E5248]">
          {shortDesc ||
            "Your short appetizing description appears here on the customer menu."}
        </p>
        <div className="mt-4 flex items-center justify-between border-t border-[#362019]/10 pt-3">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-xl font-bold text-[#362019]">
              {formatPrice(previewPrice)}
            </span>
            {originalPrice && Number(originalPrice) > previewPrice && (
              <span className="text-xs text-[#6E5248] line-through">
                {formatPrice(Number(originalPrice))}
              </span>
            )}
          </div>
          <span className="rounded-full bg-[#7C1835] px-4 py-1.5 text-xs font-semibold text-[#FFFBF7]">
            {availabilityStatus === "available" ? "+ Add" : "Paused"}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() =>
              dirty ? setShowLeaveConfirm(true) : router.push("/admin/menu")
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C1835] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Menu Management
          </button>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#362019]">
            {mode === "edit" ? "Edit Dish:" : "Add New"}{" "}
            <span className="font-script font-normal text-[#7C1835]">
              {mode === "edit" ? initialDish?.name : "Menu Dish"}
            </span>
          </h1>
          <p className="mt-0.5 text-xs text-[#6E5248]">
            Step {step} of 9 — {WIZARD_STEPS[step - 1].title}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dirty && (
            <span className="rounded-full bg-[#F6D398]/60 px-3 py-1 text-xs font-semibold text-[#362019]">
              Unsaved changes
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={() => handleSave("draft")}
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={saving}
            onClick={() => {
              if (validateAll()) setShowPublishConfirm(true);
            }}
          >
            <Send className="h-3.5 w-3.5" />
            {mode === "edit" ? "Save & Publish" : "Publish Dish"}
          </Button>
        </div>
      </div>

      {/* 9-Step Progress Stepper */}
      <div className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-3 shadow-card">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {WIZARD_STEPS.map((s) => {
            const active = step === s.num;
            const completed = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer",
                  active
                    ? "bg-[#7C1835] text-[#FFFBF7] shadow-burgundy"
                    : completed
                      ? "bg-emerald-50 text-emerald-900 border border-emerald-700/20"
                      : "bg-[#FFF0E5]/60 text-[#6E5248] hover:text-[#362019]"
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold",
                    active
                      ? "bg-[#F6D398] text-[#362019]"
                      : completed
                        ? "bg-emerald-600 text-white"
                        : "bg-white text-[#362019]"
                  )}
                >
                  {completed ? <Check className="h-3 w-3" /> : s.num}
                </span>
                <span>{s.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Active Step Content + Live Card Preview */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* STEP 1: Basic Information */}
          {step === 1 && (
            <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4">
              <h2 className="font-display text-xl font-bold text-[#362019]">
                Step 1: Basic Information
              </h2>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[#362019]">
                    Dish Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      markDirty();
                    }}
                    placeholder="e.g., Smoked Burrata & Fig Flatbread"
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-[#7C1835]">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Item Code (SKU)
                  </label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => {
                      setSku(e.target.value.toUpperCase());
                      markDirty();
                    }}
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm font-mono text-[#362019] focus:border-[#7C1835] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#362019]">
                  Short Description * (Shown on Menu Card)
                </label>
                <input
                  type="text"
                  value={shortDesc}
                  onChange={(e) => {
                    setShortDesc(e.target.value);
                    markDirty();
                  }}
                  placeholder="Crisp sourdough base topped with creamy burrata, roasted figs & wild honey."
                  className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
                />
                {errors.shortDesc && (
                  <p className="mt-1 text-xs text-[#7C1835]">
                    {errors.shortDesc}
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#362019]">
                  Full Description (Shown when Guest Taps Dish)
                </label>
                <textarea
                  rows={3}
                  value={fullDesc}
                  onChange={(e) => {
                    setFullDesc(e.target.value);
                    markDirty();
                  }}
                  placeholder="Describe sourcing, flavor profile, or preparation style..."
                  className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Dietary Type
                  </label>
                  <select
                    value={foodType}
                    onChange={(e) => {
                      setFoodType(e.target.value as FoodType);
                      markDirty();
                    }}
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-3.5 py-2.5 text-sm text-[#362019]"
                  >
                    <option value="veg">Vegetarian</option>
                    <option value="non_veg">Non-Vegetarian</option>
                    <option value="vegan">Vegan</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-end gap-4 pb-2 text-xs">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isBestseller}
                      onChange={(e) => {
                        setIsBestseller(e.target.checked);
                        markDirty();
                      }}
                      className="accent-[#7C1835]"
                    />
                    Bestseller
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPopular}
                      onChange={(e) => {
                        setIsPopular(e.target.checked);
                        markDirty();
                      }}
                      className="accent-[#7C1835]"
                    />
                    Popular
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isChefSpecial}
                      onChange={(e) => {
                        setIsChefSpecial(e.target.checked);
                        markDirty();
                      }}
                      className="accent-[#7C1835]"
                    />
                    Chef Special
                  </label>
                </div>
              </div>
            </section>
          )}

          {/* STEP 2: Upload Food Image */}
          {step === 2 && (
            <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4">
              <h2 className="font-display text-xl font-bold text-[#362019]">
                Step 2: Upload Food Image
              </h2>

              <div className="grid gap-5 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#362019]/15 bg-[#FFF0E5]">
                    {mainImage ? (
                      <Image
                        src={mainImage}
                        alt="Main dish preview"
                        fill
                        unoptimized={mainImage.startsWith("data:")}
                        sizes="280px"
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <label className="inline-flex items-center gap-1.5 rounded-full bg-[#7C1835] px-4 py-2 text-xs font-semibold text-[#FFFBF7] hover:bg-[#5E1027] cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      {mainImage ? "Replace Photo" : "Upload Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleMainImageUpload}
                        className="hidden"
                      />
                    </label>
                    {mainImage && (
                      <button
                        type="button"
                        onClick={() => {
                          setMainImage("");
                          markDirty();
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#362019]/15 px-3 py-2 text-xs font-semibold text-[#6E5248] hover:text-[#7C1835] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                  {errors.mainImage && (
                    <p className="mt-1 text-xs text-[#7C1835]">
                      {errors.mainImage}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-7 space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-[#362019]">
                      Or Pick from Cafe Studio Library
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {PRESET_FOOD_IMAGES.map((preset) => (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => {
                            setMainImage(preset.url);
                            markDirty();
                          }}
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                            mainImage === preset.url
                              ? "border-[#7C1835] bg-[#7C1835] text-white"
                              : "border-[#362019]/12 bg-[#FFF0E5]/60 text-[#362019] hover:border-[#7C1835]/40"
                          )}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#362019]">
                        Additional Gallery Photos ({galleryImages.length})
                      </p>
                      <label className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C1835] hover:underline cursor-pointer">
                        <ImagePlus className="h-3.5 w-3.5" />
                        Add Photos
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleGalleryUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {galleryImages.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {galleryImages.map((img, i) => (
                          <div
                            key={`${img.slice(0, 20)}-${i}`}
                            className="group relative h-16 w-16 overflow-hidden rounded-xl border border-[#362019]/15"
                          >
                            <Image
                              src={img}
                              alt={`Gallery ${i + 1}`}
                              fill
                              unoptimized={img.startsWith("data:")}
                              sizes="64px"
                              className="object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setGalleryImages((prev) =>
                                  prev.filter((_, idx) => idx !== i)
                                );
                                markDirty();
                              }}
                              aria-label="Remove gallery photo"
                              className="absolute right-0.5 top-0.5 rounded-full bg-[#362019]/80 p-1 text-white opacity-0 group-hover:opacity-100 cursor-pointer"
                            >
                              <Trash2 className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* STEP 3: Select Category */}
          {step === 3 && (
            <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4">
              <h2 className="font-display text-xl font-bold text-[#362019]">
                Step 3: Select Category
              </h2>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => {
                  const selected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setCategory(cat.id);
                        markDirty();
                      }}
                      className={cn(
                        "rounded-2xl border p-4 text-left transition-all cursor-pointer",
                        selected
                          ? "border-[#7C1835] bg-[#7C1835] text-[#FFFBF7] shadow-burgundy"
                          : "border-[#362019]/12 bg-white text-[#362019] hover:border-[#7C1835]/40"
                      )}
                    >
                      <p className="font-display text-base font-bold">
                        {cat.name}
                      </p>
                      <p
                        className={cn(
                          "mt-1 text-[11px] line-clamp-2",
                          selected ? "text-[#FFF0E5]/85" : "text-[#6E5248]"
                        )}
                      >
                        {cat.description}
                      </p>
                    </button>
                  );
                })}
              </div>
              {errors.category && (
                <p className="text-xs text-[#7C1835]">{errors.category}</p>
              )}

              <div>
                <label className="text-xs font-semibold text-[#362019]">
                  Subcategory / Collection Tag (Optional)
                </label>
                <input
                  type="text"
                  value={subcategory}
                  onChange={(e) => {
                    setSubcategory(e.target.value);
                    markDirty();
                  }}
                  placeholder="e.g., Signature Classics"
                  className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm text-[#362019]"
                />
              </div>
            </section>
          )}

          {/* STEP 4: Set Price */}
          {step === 4 && (
            <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4">
              <h2 className="font-display text-xl font-bold text-[#362019]">
                Step 4: Set Price
              </h2>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm font-bold text-[#7C1835]"
                  />
                  {errors.price && (
                    <p className="mt-1 text-xs text-[#7C1835]">
                      {errors.price}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Compare-At Price (₹ Optional)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={originalPrice}
                    onChange={(e) => {
                      setOriginalPrice(e.target.value);
                      markDirty();
                    }}
                    placeholder="e.g. 549"
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm text-[#362019]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Cafe GST (%)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={taxRate}
                    onChange={(e) => {
                      setTaxRate(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm text-[#362019]"
                  />
                </div>
              </div>
            </section>
          )}

          {/* STEP 5: Add Sizes and Customizations */}
          {step === 5 && (
            <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-5">
              <h2 className="font-display text-xl font-bold text-[#362019]">
                Step 5: Add Sizes and Customizations
              </h2>

              <div>
                <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#362019] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableSizes}
                    onChange={(e) => {
                      setEnableSizes(e.target.checked);
                      markDirty();
                    }}
                    className="h-4 w-4 accent-[#7C1835]"
                  />
                  Enable Multiple Portion Sizes (Small, Medium, Large)
                </label>

                {enableSizes && (
                  <div className="mt-3 space-y-2 rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/55 p-4">
                    {sizes.map((sz, idx) => (
                      <div
                        key={sz.id}
                        className="grid grid-cols-12 items-center gap-2"
                      >
                        <input
                          type="text"
                          value={sz.label}
                          onChange={(e) => {
                            setSizes((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, label: e.target.value } : s
                              )
                            );
                            markDirty();
                          }}
                          className="col-span-6 rounded-xl border border-[#362019]/15 bg-white px-3 py-2 text-xs text-[#362019]"
                          placeholder="Size label"
                        />
                        <input
                          type="number"
                          step="1"
                          value={sz.priceDelta}
                          onChange={(e) => {
                            setSizes((prev) =>
                              prev.map((s, i) =>
                                i === idx
                                  ? { ...s, priceDelta: Number(e.target.value) }
                                  : s
                              )
                            );
                            markDirty();
                          }}
                          className="col-span-4 rounded-xl border border-[#362019]/15 bg-white px-3 py-2 text-xs text-[#362019]"
                          placeholder="+/- ₹ delta"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setSizes((prev) =>
                              prev.filter((_, i) => i !== idx)
                            );
                            markDirty();
                          }}
                          aria-label="Remove size"
                          className="col-span-2 flex justify-center text-[#6E5248] hover:text-[#7C1835] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setSizes((prev) => [
                          ...prev,
                          {
                            id: `sz_${Date.now()}`,
                            label: "Extra Large",
                            priceDelta: 180,
                          },
                        ]);
                        markDirty();
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C1835] hover:underline cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Size Tier
                    </button>
                  </div>
                )}
              </div>

              <div className="border-t border-[#362019]/10 pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#362019]">
                    Customization Groups (Add-ons, Crusts, Spice)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {["Choose Crust", "Extra Cheese", "Additional Toppings"].map(
                      (preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => addCustomizationGroup(preset)}
                          className="rounded-full border border-[#7C1835]/25 bg-[#FFF0E5] px-3 py-1 text-[11px] font-semibold text-[#7C1835] hover:bg-[#7C1835] hover:text-white cursor-pointer"
                        >
                          + {preset}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {customizationGroups.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-[#362019]/15 p-4 text-center text-xs text-[#6E5248]">
                    No customization groups yet. Use a preset button above if needed.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {customizationGroups.map((group) => (
                      <div
                        key={group.id}
                        className="rounded-2xl border border-[#362019]/12 bg-[#FFF0E5]/45 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <input
                            type="text"
                            value={group.name}
                            onChange={(e) =>
                              updateGroup(group.id, { name: e.target.value })
                            }
                            className="rounded-xl border border-[#362019]/15 bg-white px-3 py-1.5 text-sm font-bold text-[#362019]"
                          />
                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <label className="inline-flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={group.required}
                                onChange={(e) =>
                                  updateGroup(group.id, {
                                    required: e.target.checked,
                                  })
                                }
                                className="accent-[#7C1835]"
                              />
                              Required
                            </label>
                            <button
                              type="button"
                              onClick={() => removeGroup(group.id)}
                              className="text-[#7C1835] hover:underline cursor-pointer"
                            >
                              Delete Group
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {group.options.map((opt) => (
                            <div
                              key={opt.id}
                              className="grid grid-cols-12 items-center gap-2"
                            >
                              <input
                                type="text"
                                value={opt.label}
                                onChange={(e) =>
                                  updateGroupOption(group.id, opt.id, {
                                    label: e.target.value,
                                  })
                                }
                                placeholder="Option name"
                                className="col-span-7 rounded-xl border border-[#362019]/15 bg-white px-3 py-1.5 text-xs"
                              />
                              <input
                                type="number"
                                step="1"
                                value={opt.additionalPrice}
                                onChange={(e) =>
                                  updateGroupOption(group.id, opt.id, {
                                    additionalPrice: Number(e.target.value),
                                  })
                                }
                                placeholder="+ ₹"
                                className="col-span-3 rounded-xl border border-[#362019]/15 bg-white px-3 py-1.5 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  removeGroupOption(group.id, opt.id)
                                }
                                aria-label="Delete option"
                                className="col-span-2 flex justify-center text-[#6E5248] hover:text-[#7C1835] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => addGroupOption(group.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C1835] hover:underline cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                            Add Option
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* STEP 6: Add Ingredients and Allergens */}
          {step === 6 && (
            <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-4">
              <h2 className="font-display text-xl font-bold text-[#362019]">
                Step 6: Add Ingredients and Allergens
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Key Ingredients (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={ingredientsText}
                    onChange={(e) => {
                      setIngredientsText(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Allergens (comma-separated, shown to Chefs &amp; Guests)
                  </label>
                  <input
                    type="text"
                    value={allergensText}
                    onChange={(e) => {
                      setAllergensText(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Calories (kcal)
                  </label>
                  <input
                    type="number"
                    value={calories}
                    onChange={(e) => {
                      setCalories(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Spice Level
                  </label>
                  <select
                    value={spiceLevel}
                    onChange={(e) => {
                      setSpiceLevel(
                        e.target.value as "mild" | "medium" | "spicy"
                      );
                      markDirty();
                    }}
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
                  >
                    <option value="mild">Mild</option>
                    <option value="medium">Medium</option>
                    <option value="spicy">Spicy</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Dietary Tags
                  </label>
                  <input
                    type="text"
                    value={dietaryText}
                    onChange={(e) => {
                      setDietaryText(e.target.value);
                      markDirty();
                    }}
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
                  />
                </div>
              </div>
            </section>
          )}

          {/* STEP 7: Set Preparation Time & Availability */}
          {step === 7 && (
            <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-5">
              <h2 className="font-display text-xl font-bold text-[#362019]">
                Step 7: Set Preparation Time &amp; Availability
              </h2>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#362019]">
                  Estimated Kitchen Preparation Time (Minutes)
                </label>
                <div className="flex flex-wrap gap-2">
                  {[5, 8, 10, 12, 15, 20, 25].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => {
                        setPrepTime(String(mins));
                        markDirty();
                      }}
                      className={cn(
                        "rounded-full px-4 py-2 text-xs font-bold cursor-pointer",
                        Number(prepTime) === mins
                          ? "bg-[#7C1835] text-white"
                          : "bg-[#FFF0E5] text-[#362019]"
                      )}
                    >
                      {mins} min
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    value={prepTime}
                    onChange={(e) => {
                      setPrepTime(e.target.value);
                      markDirty();
                    }}
                    className="w-24 rounded-full border border-[#362019]/15 bg-white px-3.5 py-1.5 text-xs font-bold text-center"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#362019]">
                    Live Availability Status
                  </label>
                  <select
                    value={availabilityStatus}
                    onChange={(e) => {
                      setAvailabilityStatus(
                        e.target.value as AvailabilityStatus
                      );
                      markDirty();
                    }}
                    className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm font-medium"
                  >
                    <option value="available">Available (Orderable)</option>
                    <option value="out_of_stock">Out of Stock</option>
                    <option value="temporarily_unavailable">
                      Temporarily Unavailable
                    </option>
                    <option value="scheduled">Scheduled Availability</option>
                  </select>
                </div>

                {availabilityStatus === "scheduled" && (
                  <div>
                    <label className="text-xs font-semibold text-[#362019]">
                      Scheduled Window
                    </label>
                    <input
                      type="text"
                      value={scheduledWindow}
                      onChange={(e) => {
                        setScheduledWindow(e.target.value);
                        markDirty();
                      }}
                      placeholder="e.g., 12:00 PM – 4:00 PM"
                      className="mt-1.5 w-full rounded-2xl border border-[#362019]/15 bg-white px-4 py-2.5 text-sm"
                    />
                  </div>
                )}
              </div>
            </section>
          )}

          {/* STEP 8: Preview Customer Menu */}
          {step === 8 && (
            <section className="rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] p-6 shadow-card space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#362019]">
                  Step 8: Preview Customer Menu
                </h2>
                <p className="text-xs text-[#6E5248] mt-1">
                  Verify how guests see this dish on mobile &amp; QR table menus before publishing.
                </p>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 items-start">
                <div>{previewCard}</div>
                <div className="rounded-2xl border border-[#362019]/10 bg-[#FFF0E5]/55 p-4 text-xs space-y-2.5">
                  <p className="font-bold text-[#7C1835] uppercase tracking-wider">
                    Menu Summary Check
                  </p>
                  <p>
                    <strong>Category:</strong>{" "}
                    <span className="capitalize">{category}</span>
                    {subcategory ? ` (${subcategory})` : ""}
                  </p>
                  <p>
                    <strong>Price:</strong> {formatPrice(previewPrice)}{" "}
                    {enableSizes ? `(${sizes.length} size options)` : ""}
                  </p>
                  <p>
                    <strong>Customizations:</strong>{" "}
                    {customizationGroups.length} group(s)
                  </p>
                  <p>
                    <strong>Ingredients:</strong> {ingredientsText || "—"}
                  </p>
                  <p>
                    <strong>Allergens:</strong> {allergensText || "None"}
                  </p>
                  <p>
                    <strong>Prep Time:</strong> {prepTime} mins •{" "}
                    <strong>Status:</strong>{" "}
                    {availabilityStatus.replace(/_/g, " ")}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* STEP 9: Save Draft or Publish */}
          {step === 9 && (
            <section className="rounded-3xl border border-[#7C1835]/20 bg-[#FFFBF7] p-6 shadow-card space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#362019]">
                  Step 9: Save Draft or Publish
                </h2>
                <p className="text-sm text-[#6E5248] mt-1">
                  Publishing makes <strong>{name || "this dish"}</strong> available immediately across the customer website and QR table menus.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={saving}
                  onClick={() => handleSave("draft")}
                >
                  <Save className="h-4 w-4" />
                  Save as Draft
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  disabled={saving}
                  onClick={() => {
                    if (validateAll()) setShowPublishConfirm(true);
                  }}
                >
                  <Send className="h-4 w-4" />
                  {mode === "edit"
                    ? "Save & Publish Dish"
                    : "Publish to Customer Menu"}
                </Button>
              </div>
            </section>
          )}

          {/* Wizard Navigation Footer */}
          <div className="flex items-center justify-between rounded-3xl border border-[#362019]/10 bg-[#FFFBF7] px-5 py-4 shadow-card">
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={step <= 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              Previous Step
            </Button>

            <span className="text-xs font-semibold text-[#6E5248]">
              Step {step} / 9
            </span>

            {step < 9 ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handleNextStep}
              >
                Next: {WIZARD_STEPS[step].short}
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={saving}
                onClick={() => {
                  if (validateAll()) setShowPublishConfirm(true);
                }}
              >
                <Send className="h-4 w-4" />
                Publish Now
              </Button>
            )}
          </div>
        </div>

        {/* Side Live Card Preview (Desktop Steps 1–7 & 9) */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-3xl border border-[#362019]/10 bg-[#FFF0E5] p-5 shadow-card">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#7C1835]">
                <Sparkles className="h-3.5 w-3.5" />
                Live Customer Card Preview
              </p>

              <div className="mt-4">{previewCard}</div>

              <div className="mt-4 flex items-center justify-between text-xs text-[#6E5248]">
                <span className="inline-flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5 text-[#7C1835]" />
                  {calories || 450} kcal
                </span>
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  Syncs to /{category}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Confirmation Modals */}
      <ConfirmModal
        open={showPublishConfirm}
        tone="primary"
        title={
          mode === "edit" ? "Publish Updated Dish?" : "Publish Dish to Live Menu?"
        }
        description={`"${name || "This dish"}" will immediately appear in the customer-facing "${category}" category and QR table ordering menu.`}
        confirmLabel={saving ? "Publishing..." : "Confirm & Publish"}
        loading={saving}
        onConfirm={() => handleSave("published")}
        onCancel={() => setShowPublishConfirm(false)}
      />

      <ConfirmModal
        open={showLeaveConfirm}
        tone="danger"
        title="Discard Unsaved Changes?"
        description="You have unsaved edits to this dish. Leaving now will discard your changes."
        confirmLabel="Discard & Leave"
        cancelLabel="Stay Here"
        onConfirm={() => {
          setDirty(false);
          router.push("/admin/menu");
        }}
        onCancel={() => setShowLeaveConfirm(false)}
      />
    </div>
  );
}
