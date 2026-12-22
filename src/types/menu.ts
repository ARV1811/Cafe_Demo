export type MenuCategoryId = string;

export type FoodType = "veg" | "non_veg" | "vegan";

export type AvailabilityStatus =
  | "available"
  | "out_of_stock"
  | "temporarily_unavailable"
  | "scheduled";

export type PublishStatus = "published" | "draft";

export interface MenuCategory {
  id: MenuCategoryId;
  name: string;
  slug: string;
  description: string;
  image?: string;
  order: number;
  isEnabled: boolean;
  itemCount?: number;
}

export interface MenuItemSize {
  id: string;
  label: string;
  priceDelta: number;
}

export interface MenuItemAddon {
  id: string;
  label: string;
  price: number;
}

export interface CustomizationGroupOption {
  id: string;
  label: string;
  additionalPrice: number;
}

export interface CustomizationGroup {
  id: string;
  name: string;
  required: boolean;
  minSelection: number;
  maxSelection: number;
  options: CustomizationGroupOption[];
}

export interface NutritionInfo {
  calories: number;
  protein: string;
  carbs: string;
  fat: string;
}

export interface MenuItem {
  id: string;
  sku: string;
  name: string;
  slug: string;
  category: string;
  subcategory?: string;
  description: string;
  longDescription?: string;
  price: number;
  originalPrice?: number;
  taxRate?: number;
  image: string;
  galleryImages?: string[];
  isVeg: boolean;
  foodType: FoodType;
  isPopular?: boolean;
  isBestseller?: boolean;
  isChefSpecial?: boolean;
  isNew?: boolean;
  rating: number;
  reviewCount: number;
  prepTimeMinutes: number;
  spiceLevel?: "mild" | "medium" | "spicy";
  ingredients: string[];
  allergens?: string[];
  dietaryInfo?: string[];
  sizes?: MenuItemSize[];
  addons?: MenuItemAddon[];
  customizationGroups?: CustomizationGroup[];
  nutrition?: NutritionInfo;
  availabilityStatus: AvailabilityStatus;
  publishStatus: PublishStatus;
  scheduledWindow?: string;
  available: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CreateMenuItemInput = Omit<
  MenuItem,
  "id" | "slug" | "rating" | "reviewCount" | "createdAt" | "updatedAt" | "available"
> & {
  slug?: string;
};

export type UpdateMenuItemInput = Partial<CreateMenuItemInput> & {
  available?: boolean;
};

export interface HeroSlide {
  id: string;
  badge: string;
  headlineTop: string;
  headlineScript: string;
  subheadline: string;
  description: string;
  primaryCtaLabel: string;
  primaryCtaLink?: string;
  secondaryCtaLabel: string;
  secondaryCtaLink?: string;
  featuredDishName: string;
  featuredDishPrice: number;
  featuredDishId: string;
  image: string;
  accentNote: string;
}
