# Tushinde Market

A multi-vendor e-commerce marketplace. Vendors run their own storefronts and product
catalogues; shoppers browse across all of them in one place.

## What it does

- **Shoppers** — browse by category, search, product detail pages, cart, wishlist,
  star ratings and reviews, contact a vendor directly about a listing
- **Vendors** — register, list and edit products with image upload, manage their own
  catalogue
- **Admins** — vendor approval and management, per-vendor detail views, platform
  dashboard

Light and dark themes throughout, and a bottom navigation bar so it works as a
mobile-first marketplace rather than a desktop site squeezed onto a phone.

## Stack

React 19 · TypeScript · Vite · React Router · Recharts · ESLint

## Architecture

State is split into five focused React contexts rather than one global store, each
with its value type separated from its provider so consumers import the type without
pulling in the provider:

```
src/context/
  AuthContext      sign-in, registration, password reset, roles
  DataContext      products, vendors, categories
  CartContext      cart contents and totals
  WishlistContext  saved items
  ThemeContext     light/dark
```

```
src/
  pages/        home, category, search, product detail, cart, profile,
                registration, admin dashboard, admin vendor detail, contact
  components/   product card, product form modal, image uploader, category modal,
                contact-vendor modal, star rating, header, bottom nav, toaster
  hooks/
  utils/
```

## Running locally

**Prerequisites:** Node.js

```bash
npm install
npm run dev
```

| Script | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Type-check (`tsc -b`) then build |
| `npm run preview` | Serve the build |
| `npm run lint` | ESLint |

---

Built by [Mark Odhiambo Musumba](https://github.com/okiyomark01).
