import { Coupon, MenuCategory, MenuItem, Offer } from "@/types";

export type EditorialTemplateKind =
  | "welcome"
  | "signature"
  | "chapter_catalogue"
  | "full_feature"
  | "beverage_journal"
  | "seasonal_special"
  | "chapter_end"
  | "filtered_results";

export interface EditorialChapterLink {
  id: string;
  chapterCode: string;
  label: string;
  categoryId?: string;
  spreadIndex: number;
  kind: "welcome" | "food" | "coffee" | "dessert" | "seasonal";
}

export interface EditorialSpread {
  key: string;
  chapterCode: string;
  chapterTitle: string;
  chapterSubtitle?: string;
  chapterId: string;
  category?: MenuCategory;
  template: EditorialTemplateKind;
  artworkKind: "welcome" | "food" | "coffee" | "dessert" | "seasonal";
  leftFolioNumber: string;
  rightFolioNumber: string;
  items: MenuItem[];
  featuredItem?: MenuItem;
  offers?: Offer[];
  coupons?: Coupon[];
  chefNote?: string;
  nextChapterLabel?: string;
  nextChapterSpreadIndex?: number;
}
