# Brew & Bite Cafe — Premium Restaurant & QR Table Ordering Frontend

> **Good Food. Good Mood.** • **Eat Well. Live Better.**

A modern, warm editorial restaurant website and mobile QR table-ordering experience built for **Brew & Bite Cafe** using Next.js App Router, TypeScript, Tailwind CSS, Motion (Framer Motion), GSAP, Zustand, React Hook Form, and Zod.

---

## Features

- **4-Slide Cinematic Hero**: Wood-fired Pizza, Handmade Pasta, Seared Brioche Burger, and Desserts & Espresso with GSAP progress timelines, floating parallax accents, and smooth Motion transitions.
- **Interactive Menu & Food Detail Modal**: Search, Vegetarian-only filter, animated category tabs (`All`, `Pizza`, `Pasta`, `Burger`, `Drinks`, `Desserts`, `Snacks`), size selection, optional add-ons, kitchen notes, and nutrition summary.
- **QR Code Table Ordering (`/menu?table=T12`)**: Directly opens in the mobile browser with zero app install required, displays the scanned table & zone banner, switches dining mode to `dine_in`, and includes a one-handed sticky mobile bottom bar.
- **Zustand Shopping Cart**: Persistent slide-out drawer and dedicated `/cart` page with quantity controls, promo code validation (`WELCOME15`, `PIZZABREW`, `WEEKEND20`, `BITEBOGO`), tax & delivery fee calculation.
- **Validated Checkout & Live Order Tracking**: React Hook Form + Zod validation for Dine-In, Takeaway, and Delivery; Cash / UPI / Card placeholder selector; animated order confirmation (`/orders/[orderId]`) and simulated live 5-stage kitchen status timeline (`Order Placed` → `Accepted` → `Preparing` → `Ready` → `Served / Delivered`).
- **Owner Admin Panel (`/admin`)**: Full restaurant management studio with Dashboard KPIs & Weekly Sales chart, Menu Management (`/admin/menu`), Add/Edit Dish forms (`/admin/menu/new`, `/admin/menu/[id]/edit`) with local image previews & dynamic customization groups, Dynamic Categories (`/admin/categories`), Order Queue (`/admin/orders`), Table & QR Code Generator (`/admin/tables`), Offers & Coupons (`/admin/offers`), Homepage CMS (`/admin/homepage`), Customers (`/admin/customers`), Reviews (`/admin/reviews`), Analytics (`/admin/analytics`), Staff Role Access (`/admin/staff`), and Settings (`/admin/settings`).
- **Real-Time Admin ↔ Storefront Synchronization**: Backed by a shared `cafeRepository` (`src/repositories/cafeRepository.ts`) so publishing a new dish, editing prices/images, toggling Out of Stock, or updating categories/offers reflects immediately on the customer website.
- **Editorial Brand Sections**: Seasonal Offers, Our Story & Animated Counters, Testimonials Carousel, Contact Form & Map card, and Newsletter Footer.

---

## Tech Stack & Dependencies

| Package | Version | Purpose |
| --- | --- | --- |
| `next` | `^15.2.4` | App Router framework & image optimization |
| `react` / `react-dom` | `^19.0.0` | UI library |
| `typescript` | `^5.7.3` | Static typing |
| `tailwindcss` / `@tailwindcss/postcss` | `^4.0.9` | Utility-first styling & custom theme tokens |
| `motion` | `^12.4.7` | Layout animations, drawers, modals, scroll reveals |
| `gsap` | `^3.12.7` | Hero progress timeline & desktop floating parallax |
| `zustand` | `^5.0.3` | Cart, table QR session, order, and UI state |
| `lucide-react` | `^0.475.0` | Consistent UI iconography |
| `react-hook-form` | `^7.54.2` | Performant form state management |
| `zod` / `@hookform/resolvers` | `^3.24.2` / `^5.0.1` | Schema-based form validation |
| `clsx` / `tailwind-merge` | `^2.1.1` / `^3.0.2` | Safe conditional class merging |

---

## Installation & Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Open in your browser
# Home: http://localhost:3000
# QR Table Ordering Demo: http://localhost:3000/menu?table=T12
```

Production build check:

```bash
npm run build
npm run start
```

---

## Project Folder Structure

```text
src/
  app/
    layout.tsx                  # Root layout, Google Fonts (Playfair Display, Poppins, Dancing Script)
    globals.css                 # Tailwind v4 theme palette & editorial shadows
    page.tsx                    # Home page
    menu/page.tsx               # Full Menu & QR Table Ordering (?table=T12)
    cart/page.tsx               # Dedicated Shopping Cart page
    checkout/page.tsx           # Validated Checkout flow
    orders/page.tsx             # Recent Orders list
    orders/[orderId]/page.tsx   # Order Confirmation & Live Order Tracking timeline
  components/
    animations/                 # Motion primitives respecting prefers-reduced-motion
    cart/                       # CartDrawer, CartItemRow, CartSummary, CouponBox
    checkout/                   # CheckoutForm
    hero/                       # HeroSection 4-slide experience
    layout/                     # AppShell, Footer, MobileBottomNav
    menu/                       # MenuSection, MenuCard, MenuCategoryTabs, FoodDetailModal
    navbar/                     # Navbar, MobileDrawer, SearchModal
    order-tracking/             # OrderTrackingTimeline
    qr-order/                   # TableBanner, TableSelectorModal
    sections/                   # OffersSection, AboutSection, TestimonialsSection, ContactSection
    ui/                         # Button, Badge, VegIndicator, States, ToastContainer
  data/                         # Typed mock data (menu, categories, offers, coupons, tables, heroSlides)
  features/                     # Domain hooks (useMenuData, useCartTotals, useOrderSubmission, useOrderTracking, useTableSession)
  hooks/                        # Generic hooks (useDebounce, useMediaQuery, useReducedMotionSafe, useScrollPosition)
  lib/                          # Validation schemas (Zod), currency/time formatters, class utils
  services/
    api/                        # Centralized apiClient.ts & endpoints.ts
    mock/                       # Simulated async mock implementations
    menuService.ts              # menuService.getMenu(), getCategories(), getMenuItemById()
    orderService.ts             # orderService.createOrder(), getOrderById(), getOrderStatus()
    couponService.ts            # couponService.validateCoupon(), getActiveOffers()
    tableService.ts             # tableService.getTableDetails(), getAllTables()
  store/                        # Zustand stores (useCartStore, useTableStore, useOrderStore, useUIStore)
  types/                        # TypeScript interfaces (MenuItem, CartItem, Order, Coupon, Table, etc.)
```

---

## Replacing the Mock Service Layer with a Real Backend API

All UI components and feature hooks call only the service facades in `src/services/` (`menuService`, `orderService`, `couponService`, `tableService`) — no component contains hardcoded fetch logic or mock data imports for async flows.

To connect a real REST backend:

1. **Configure Environment Variables** in `.env.local`:
   ```env
   NEXT_PUBLIC_USE_MOCK_API=false
   NEXT_PUBLIC_API_BASE_URL=https://api.your-domain.com/v1
   ```
2. **Verify API Endpoints** in [`src/services/api/endpoints.ts`](src/services/api/endpoints.ts):
   Update `API_ENDPOINTS` (`MENU`, `ORDERS`, `ORDER_STATUS`, `COUPONS_VALIDATE`, `TABLE_DETAILS`, etc.) if your backend routes differ.
3. **Match the `ApiResponse<T>` Contract** in [`src/types/api.ts`](src/types/api.ts):
   Your REST endpoints should return JSON matching `{ success: boolean, data: T, message?: string }`, or map the response shape inside [`src/services/api/apiClient.ts`](src/services/api/apiClient.ts).
4. **Authentication Headers**:
   Add Bearer tokens or session headers inside `apiRequest()` in `src/services/api/apiClient.ts`. Zero changes to React UI components are needed.
