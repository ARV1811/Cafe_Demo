import { cafeRepository } from "@/repositories/cafeRepository";
import { ServiceError } from "@/services/api/apiClient";
import {
  ApiResponse,
  AvailabilityStatus,
  CreateMenuItemInput,
  FoodType,
  MenuCategoryId,
  MenuItem,
  PublishStatus,
  UpdateMenuItemInput,
} from "@/types";
import { simulateNetworkDelay } from "./mockDelay";

export interface MenuQueryParams {
  category?: MenuCategoryId;
  search?: string;
  vegOnly?: boolean;
  foodType?: FoodType | "all";
  bestsellerOnly?: boolean;
  maxPrice?: number;
  maxPrepMinutes?: number;
  availabilityStatus?: AvailabilityStatus | "all";
  publishStatus?: PublishStatus | "all";
  includeDrafts?: boolean;
  includeDisabledCategories?: boolean;
  sortBy?: "newest" | "price_asc" | "price_desc" | "popular" | "rating" | "name" | "prep_asc";
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function mockGetMenu(
  params?: MenuQueryParams
): Promise<ApiResponse<MenuItem[]>> {
  await simulateNetworkDelay(160);

  const snapshot = cafeRepository.getSnapshot();
  const disabledCategoryIds = new Set(
    snapshot.categories.filter((c) => !c.isEnabled).map((c) => c.id)
  );

  let results = [...snapshot.menuItems];

  if (!params?.includeDrafts) {
    results = results.filter((item) => item.publishStatus === "published");
  }

  if (!params?.includeDisabledCategories) {
    results = results.filter((item) => !disabledCategoryIds.has(item.category));
  }

  if (params?.category && params.category !== "all") {
    results = results.filter((item) => item.category === params.category);
  }

  if (params?.vegOnly) {
    results = results.filter((item) => item.isVeg);
  }

  if (params?.foodType && params.foodType !== "all") {
    results = results.filter((item) => item.foodType === params.foodType);
  }

  if (params?.bestsellerOnly) {
    results = results.filter((item) => item.isBestseller || item.isPopular);
  }

  if (typeof params?.maxPrice === "number") {
    results = results.filter((item) => item.price <= params.maxPrice!);
  }

  if (typeof params?.maxPrepMinutes === "number") {
    results = results.filter(
      (item) => item.prepTimeMinutes <= params.maxPrepMinutes!
    );
  }

  if (params?.availabilityStatus && params.availabilityStatus !== "all") {
    results = results.filter(
      (item) => item.availabilityStatus === params.availabilityStatus
    );
  }

  if (params?.publishStatus && params.publishStatus !== "all") {
    results = results.filter(
      (item) => item.publishStatus === params.publishStatus
    );
  }

  if (params?.search?.trim()) {
    const query = params.search.trim().toLowerCase();
    results = results.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query) ||
        item.ingredients.some((ing) => ing.toLowerCase().includes(query))
    );
  }

  switch (params?.sortBy) {
    case "price_asc":
      results.sort((a, b) => a.price - b.price);
      break;
    case "price_desc":
      results.sort((a, b) => b.price - a.price);
      break;
    case "popular":
      results.sort((a, b) => b.reviewCount - a.reviewCount);
      break;
    case "rating":
      results.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case "name":
      results.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case "prep_asc":
      results.sort((a, b) => a.prepTimeMinutes - b.prepTimeMinutes);
      break;
    case "newest":
    default:
      results.sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
      break;
  }

  return {
    success: true,
    data: results,
    meta: {
      timestamp: new Date().toISOString(),
      total: results.length,
    },
  };
}

export async function mockGetMenuItemById(
  id: string
): Promise<ApiResponse<MenuItem>> {
  await simulateNetworkDelay(100);

  const snapshot = cafeRepository.getSnapshot();
  const found = snapshot.menuItems.find(
    (item) => item.id === id || item.slug === id
  );
  if (!found) {
    throw new ServiceError({
      code: "MENU_ITEM_NOT_FOUND",
      message: "The requested menu dish could not be found.",
      statusCode: 404,
    });
  }

  return {
    success: true,
    data: found,
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockCreateMenuItem(
  data: CreateMenuItemInput
): Promise<ApiResponse<MenuItem>> {
  await simulateNetworkDelay(280);

  const now = new Date().toISOString();
  const id = `dish_${Date.now().toString(36)}`;
  const slug = data.slug?.trim() || `${slugify(data.name)}-${id.slice(-4)}`;

  const addonsFromGroups =
    data.customizationGroups?.flatMap((grp) =>
      grp.options.map((opt) => ({
        id: opt.id,
        label: `${grp.name}: ${opt.label}`,
        price: opt.additionalPrice,
      }))
    ) ?? [];

  const newItem: MenuItem = {
    ...data,
    id,
    slug,
    isVeg: data.foodType === "veg" || data.foodType === "vegan",
    addons: data.addons?.length ? data.addons : addonsFromGroups,
    rating: 5.0,
    reviewCount: 1,
    available:
      data.availabilityStatus === "available" &&
      data.publishStatus === "published",
    createdAt: now,
    updatedAt: now,
  };

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    menuItems: [newItem, ...prev.menuItems],
  }));

  return {
    success: true,
    data: newItem,
    message:
      newItem.publishStatus === "published"
        ? "Dish published to the customer menu."
        : "Dish saved as draft.",
    meta: { timestamp: now },
  };
}

export async function mockUpdateMenuItem(
  id: string,
  data: UpdateMenuItemInput
): Promise<ApiResponse<MenuItem>> {
  await simulateNetworkDelay(240);

  let updatedItem: MenuItem | null = null;
  const now = new Date().toISOString();

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    menuItems: prev.menuItems.map((item) => {
      if (item.id !== id) return item;
      const nextFoodType = data.foodType ?? item.foodType;
      const nextAvailability = data.availabilityStatus ?? item.availabilityStatus;
      const nextPublish = data.publishStatus ?? item.publishStatus;
      const nextGroups = data.customizationGroups ?? item.customizationGroups;
      const derivedAddons =
        nextGroups?.flatMap((grp) =>
          grp.options.map((opt) => ({
            id: opt.id,
            label: `${grp.name}: ${opt.label}`,
            price: opt.additionalPrice,
          }))
        ) ?? item.addons;

      updatedItem = {
        ...item,
        ...data,
        foodType: nextFoodType,
        isVeg:
          data.isVeg !== undefined
            ? data.isVeg
            : nextFoodType === "veg" || nextFoodType === "vegan",
        availabilityStatus: nextAvailability,
        publishStatus: nextPublish,
        addons: data.addons ?? derivedAddons,
        available:
          nextAvailability === "available" && nextPublish === "published",
        updatedAt: now,
      };
      return updatedItem;
    }),
  }));

  if (!updatedItem) {
    throw new ServiceError({
      code: "MENU_ITEM_NOT_FOUND",
      message: "Dish not found for update.",
      statusCode: 404,
    });
  }

  return {
    success: true,
    data: updatedItem,
    message: "Dish updated successfully.",
    meta: { timestamp: now },
  };
}

export async function mockDeleteMenuItem(
  id: string
): Promise<ApiResponse<{ deletedId: string }>> {
  await simulateNetworkDelay(200);

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    menuItems: prev.menuItems.filter((item) => item.id !== id),
  }));

  return {
    success: true,
    data: { deletedId: id },
    message: "Dish deleted from menu.",
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockUpdateAvailability(
  id: string,
  status: AvailabilityStatus
): Promise<ApiResponse<MenuItem>> {
  return mockUpdateMenuItem(id, { availabilityStatus: status });
}

export async function mockPublishMenuItem(
  id: string,
  publishStatus: PublishStatus = "published"
): Promise<ApiResponse<MenuItem>> {
  return mockUpdateMenuItem(id, { publishStatus });
}
