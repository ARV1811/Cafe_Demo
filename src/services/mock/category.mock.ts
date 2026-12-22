import { cafeRepository } from "@/repositories/cafeRepository";
import { ServiceError } from "@/services/api/apiClient";
import { ApiResponse, MenuCategory } from "@/types";
import { simulateNetworkDelay } from "./mockDelay";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function mockGetCategories(
  includeDisabled = false
): Promise<ApiResponse<MenuCategory[]>> {
  await simulateNetworkDelay(100);

  const snapshot = cafeRepository.getSnapshot();
  const visibleItems = snapshot.menuItems.filter(
    (m) => includeDisabled || m.publishStatus === "published"
  );

  let categories = [...snapshot.categories];
  if (!includeDisabled) {
    categories = categories.filter((c) => c.isEnabled);
  }

  const enriched = categories
    .map((cat) => ({
      ...cat,
      itemCount:
        cat.id === "all"
          ? visibleItems.length
          : visibleItems.filter((item) => item.category === cat.id).length,
    }))
    .sort((a, b) => a.order - b.order);

  return {
    success: true,
    data: enriched,
    meta: {
      timestamp: new Date().toISOString(),
      total: enriched.length,
    },
  };
}

export async function mockCreateCategory(
  data: Omit<MenuCategory, "id" | "slug" | "itemCount"> & { slug?: string }
): Promise<ApiResponse<MenuCategory>> {
  await simulateNetworkDelay(200);

  const slug = data.slug?.trim() || slugify(data.name);
  const newCategory: MenuCategory = {
    ...data,
    id: slug,
    slug,
  };

  const snapshot = cafeRepository.getSnapshot();
  if (snapshot.categories.some((c) => c.id === newCategory.id)) {
    throw new ServiceError({
      code: "CATEGORY_EXISTS",
      message: `Category "${data.name}" already exists.`,
      statusCode: 409,
    });
  }

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    categories: [...prev.categories, newCategory].sort(
      (a, b) => a.order - b.order
    ),
  }));

  return {
    success: true,
    data: newCategory,
    message: "Category created.",
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockUpdateCategory(
  id: string,
  data: Partial<MenuCategory>
): Promise<ApiResponse<MenuCategory>> {
  await simulateNetworkDelay(180);

  let updated: MenuCategory | null = null;
  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    categories: prev.categories
      .map((cat) => {
        if (cat.id !== id) return cat;
        updated = { ...cat, ...data };
        return updated;
      })
      .sort((a, b) => a.order - b.order),
  }));

  if (!updated) {
    throw new ServiceError({
      code: "CATEGORY_NOT_FOUND",
      message: "Category not found.",
      statusCode: 404,
    });
  }

  return {
    success: true,
    data: updated,
    message: "Category updated.",
    meta: { timestamp: new Date().toISOString() },
  };
}

export async function mockDeleteCategory(
  id: string
): Promise<ApiResponse<{ deletedId: string }>> {
  await simulateNetworkDelay(180);

  if (id === "all") {
    throw new ServiceError({
      code: "CANNOT_DELETE_DEFAULT",
      message: "The All category cannot be deleted.",
      statusCode: 400,
    });
  }

  const snapshot = cafeRepository.getSnapshot();
  const inUseCount = snapshot.menuItems.filter((m) => m.category === id).length;
  if (inUseCount > 0) {
    throw new ServiceError({
      code: "CATEGORY_IN_USE",
      message: `Cannot delete category while ${inUseCount} dish(es) belong to it. Reassign or delete those dishes first.`,
      statusCode: 409,
    });
  }

  cafeRepository.updateSnapshot((prev) => ({
    ...prev,
    categories: prev.categories.filter((c) => c.id !== id),
  }));

  return {
    success: true,
    data: { deletedId: id },
    message: "Category deleted.",
    meta: { timestamp: new Date().toISOString() },
  };
}
