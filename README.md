<div align="center">

  <img src="public/images/bitebliss-logo.jpg" alt="BiteBliss Logo" width="120" style="border-radius: 50%;" />

  # 🧁 BiteBliss
  ### *A Little Bite, A Lot of Bliss!*

  **A modern, full-stack Luxury Cake & Dessert E-Commerce Platform** featuring an elegant customer storefront, custom cake design studio, unified Customer & Admin authentication, real-time order tracking, and a comprehensive analytics-driven Admin Dashboard.

  <br />

  ![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=111111)
  ![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=FFFFFF)
  ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=FFFFFF)
  ![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=FFFFFF)
  ![SQLite](https://img.shields.io/badge/Database-SQLite-4B2925?style=for-the-badge&logo=sqlite&logoColor=FFFFFF)
  ![JWT](https://img.shields.io/badge/Auth-JWT_%2B_bcrypt-E9A9BE?style=for-the-badge&logo=jsonwebtokens&logoColor=4B2925)
  ![Razorpay](https://img.shields.io/badge/Payments-Razorpay_%2B_COD-0C2451?style=for-the-badge&logo=razorpay&logoColor=FFFFFF)

  <br />

  <a href="#-key-features">Features</a> •
  <a href="#-visual-preview">Visual Preview</a> •
  <a href="#-tech-stack">Tech Stack</a> •
  <a href="#-getting-started">Getting Started</a> •
  <a href="#-api-overview">API Overview</a> •
  <a href="#-project-structure">Structure</a>

</div>

---

## Visual Preview

<div align="center">
  <img src="public/images/hero-cake.jpg" alt="BiteBliss Hero Showcase" width="100%" />
</div>

<br />

<table>
  <tr>
    <td align="center" width="25%">
      <img src="public/images/products/pastel-princess-birthday-cake.jpg" alt="Pastel Rosette Birthday Cake" />
      <br /><sub><b>Pastel Rosette Cake</b></sub>
    </td>
    <td align="center" width="25%">
      <img src="public/images/products/pink-strawberry-drip-cake.jpg" alt="Pink Strawberry Mirror Drip Cake" />
      <br /><sub><b>Strawberry Drip Cake</b></sub>
    </td>
    <td align="center" width="25%">
      <img src="public/images/products/eggless-rasmalai-fusion-cake.jpg" alt="Eggless Royal Rasmalai Cake" />
      <br /><sub><b>Royal Rasmalai Cake</b></sub>
    </td>
    <td align="center" width="25%">
      <img src="public/images/products/strawberry-swirl-cupcakes.jpg" alt="Strawberry Swirl Cupcakes" />
      <br /><sub><b>Strawberry Cupcakes</b></sub>
    </td>
  </tr>
</table>

---

## Key Features

### Customer Storefront
- **Editorial Bakery Homepage** — Hero showcase, Shop by Category (30 collections), Bestselling Cakes, Special Desserts, Newly Added, Custom Cakes studio banner, Special Offers & copyable coupons, Why Choose BiteBliss, Customer Reviews, Recently Viewed, Instagram Gallery, and Newsletter subscription.
- **42 Unique Products Across 30 Categories** — 15 Cake collections (*Birthday, Wedding, Anniversary, Chocolate, Black Forest, White Forest, Red Velvet, Butterscotch, Strawberry, Pineapple, Photo, Designer, Theme, Eggless, Fruit*) and 15 Dessert collections (*Cupcakes, Brownies, Cheesecakes, Donuts, Cookies, Macarons, Pastries, Truffles, Dessert Jars, Muffins, Tiramisu, Waffles, Puddings, Ice Cream Desserts, Cake Pops*). Every product has its own unique local image.
- **Smart Search & Multi-Filters** — Search by cake name, flavour, or category; filter by eggless preference, special offers, max price, customer rating, and sort by bestsellers, newest, rating, or price.
- **Rich Product Details** — Live price updates by weight/box size (`0.5 kg` → `2 kg`), flavour & eggless/with-egg selectors, custom cake message, delivery date & time slot picker, wishlist toggle, verified customer reviews, and related treats.
- **Shopping Cart & Checkout** — Persistent cart synced for signed-in users, coupon validation (`BLISS20`, `SWEET150`, `PINK10`, `WEDDING500`), dynamic delivery fee (free above ₹999), **Cash on Delivery (COD)**, and **Razorpay online payments** with server-side HMAC-SHA256 verification.
- **Custom Cake Studio** — Upload a reference cake photo, select size, flavour, theme, eggless option, message, delivery date & instructions for custom chef quotations.
- **6-Stage Live Order Tracking** — Track any Order ID across *Order Placed → Order Confirmed → Cake Preparation → Ready for Delivery → Out for Delivery → Delivered* with live status history synced directly from the Admin Dashboard.

### Unified Login & Registration System (`/login`)
- **Single Page, Two Roles** — Attractive role selector cards let users switch seamlessly between **Customer Login / Registration** and **Admin Login** without leaving the page.
- **Customer Registration & Login** — Email + password login with **Remember Me**, **Forgot Password**, and full **Create Account** validation (email format, 10-digit mobile, 5-rule live password strength meter, confirm password match, bcrypt hashing, automatic login).
- **Optional SMS OTP Support** — Extensible backend OTP service ready for **MSG91** or **Twilio** (no hardcoded OTPs in production).
- **Strictly Separate Admin Auth** — Isolated `admins` table, separate JWT claims (`type: 'admin'`), and protected HTTP-only cookies (`bb_admin_token`). Customers cannot access admin APIs (`403`), and admin credentials cannot log in through the customer form (`401`).

### Admin Dashboard (`/admin`)
- **Analytics Overview** — 8 real-time KPI cards, Monthly Revenue Area Chart, Order Status Mix Pie Chart, Bestselling Products Bar Chart (powered by Recharts), and Recent Orders table.
- **Full CRUD Management** — Add/edit/delete products & categories with image uploads, toggle availability & stock, feature bestsellers, and manage offers/coupons.
- **Order, Customer & Custom Cake Operations** — Search/filter orders and update statuses live; manage customer accounts safely (never exposing OTPs or password hashes); review custom cake inspiration photos and send price quotations.
- **Reports & CSV Export** — Daily, weekly, monthly, and annual sales reports with one-click CSV downloads for Orders, Products, and Customers.

---

## Brand Identity

| Swatch | Name | Hex |
| :--- | :--- | :--- |
| ![#F8D7E5](https://via.placeholder.com/16/F8D7E5/F8D7E5.png) | Pastel Pink | `#F8D7E5` |
| ![#FCE8EF](https://via.placeholder.com/16/FCE8EF/FCE8EF.png) | Light Pink | `#FCE8EF` |
| ![#FFF8F0](https://via.placeholder.com/16/FFF8F0/FFF8F0.png) | Cream | `#FFF8F0` |
| ![#4B2925](https://via.placeholder.com/16/4B2925/4B2925.png) | Chocolate Brown | `#4B2925` |
| ![#E9A9BE](https://via.placeholder.com/16/E9A9BE/E9A9BE.png) | Rose Pink | `#E9A9BE` |
| ![#FFFFFF](https://via.placeholder.com/16/FFFFFF/FFFFFF.png) | White | `#FFFFFF` |

> **Tip:** To replace the official cupcake logo everywhere (navbar, hero badge, unified login, admin sidebar, footer & favicon), overwrite `public/images/bitebliss-logo.jpg`.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, React Router 7, Tailwind CSS v4, Lucide Icons, Recharts
- **Backend:** Node.js, Express 4, Multer (image uploads), Helmet, CORS, Express Rate Limit
- **Database:** Built-in `node:sqlite` (WAL mode, foreign keys, zero external DB setup required)
- **Security:** `bcryptjs` (cost 12 password hashing), `jsonwebtoken` (HTTP-only cookies + Bearer support), HMAC-SHA256 Razorpay verification
- **Integrations:** Razorpay Checkout SDK, MSG91 / Twilio SMS OTP abstraction

---

## Getting Started

```bash
# 1. Clone the repository
git clone https://github.com/ramya31g/BiteBliss.git
cd BiteBliss

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env

# 4. Seed the database (30 categories, 42 products, 4 coupons, sample orders, initial admin)
npm run seed

# 5. Build frontend for production
npm run build

# 6. Start the full-stack server
npm start
```

For development with hot reload:
```bash
npm run dev
```

Visit:
- **Customer Storefront:** `http://localhost:5050`
- **Unified Login & Register:** `http://localhost:5050/login`
- **Admin Dashboard:** `http://localhost:5050/admin`

### Environment Variables (`.env`)

| Variable | Description |
| :--- | :--- |
| `PORT` | Server port (default `5050`) |
| `JWT_SECRET` / `COOKIE_SECRET` | Strong random signing secrets |
| `ADMIN_EMAIL` / `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Initial admin credentials used only by `npm run seed` (auto-generates a strong password printed once if left blank) |
| `SMS_PROVIDER` | `msg91`, `twilio`, or `console` (dev-only fallback; blocked in production) |
| `MSG91_AUTH_KEY` / `MSG91_TEMPLATE_ID` | Required if using MSG91 OTP |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM_NUMBER` | Required if using Twilio OTP |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Required for live online payments (COD works out of the box) |

---

## API Overview

| Domain | Endpoints |
| :--- | :--- |
| **Customer Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/profile`, `POST/DELETE /api/auth/addresses` |
| **OTP Auth (Optional)** | `POST /api/auth/otp/send`, `POST /api/auth/otp/verify` |
| **Catalog & Offers** | `GET /api/categories`, `GET /api/products`, `GET /api/products/:idOrSlug`, `POST /api/products/:id/reviews`, `GET /api/offers` |
| **Cart & Wishlist** | `GET/POST/PUT/DELETE /api/cart`, `GET/POST/DELETE /api/wishlist`, `POST /api/coupons/validate` |
| **Orders & Custom Cakes** | `POST /api/orders`, `POST /api/orders/razorpay/create`, `POST /api/orders/razorpay/verify`, `GET /api/orders/track/:orderNumber`, `GET /api/orders/my`, `POST /api/custom-cakes` |
| **Admin (Protected)** | `POST /api/admin/auth/login`, `GET /api/admin/dashboard`, CRUD `/api/admin/products`, `/api/admin/categories`, `/api/admin/coupons`, `/api/admin/orders`, `/api/admin/customers`, `/api/admin/custom-cakes`, `GET /api/admin/reports`, `GET /api/admin/reports/export/csv` |

### Sample Seeded Coupons
| Code | Benefit | Minimum Order |
| :--- | :--- | :--- |
| `BLISS20` | 20% Off (up to ₹400) | ₹799 |
| `SWEET150` | ₹150 Instant Off | ₹1,200 |
| `PINK10` | 10% Off (up to ₹250) | ₹399 |
| `WEDDING500` | ₹500 Off Grand Cakes | ₹2,999 |

---

## Project Structure

```text
BiteBliss/
├── public/
│   └── images/
│       ├── bitebliss-logo.jpg        # Official single-source logo & favicon
│       ├── hero-cake.jpg             # Homepage hero centerpiece
│       ├── custom-cake-banner.jpg    # Custom cake studio banner
│       └── products/                 # 42 unique local cake & dessert photos
├── server/
│   ├── db.js                         # SQLite schema & safe migrations
│   ├── index.js                      # Express API + production SPA server
│   ├── seed.js                       # Idempotent catalog, coupon & admin seeder
│   ├── middleware/                   # JWT auth guards & Multer uploads
│   ├── routes/                       # auth, catalog, customer, orders, admin
│   └── services/                     # pricing, razorpay HMAC, sms OTP
└── src/
    ├── components/                   # BrandLogo, Navbar, Footer, ProductCard, Toast
    ├── context/                      # StoreContext (cart, wishlist, auth, recents)
    ├── lib/                          # API helper, INR formatter, Razorpay loader
    └── pages/
        ├── UnifiedAuthPage.jsx       # Single Customer & Admin auth portal
        ├── HomePage.jsx              # 11-section luxury bakery homepage
        ├── ShopPage.jsx              # Search, filters & category collections
        ├── ProductDetailPage.jsx     # Customizer, reviews & related items
        ├── CartPage.jsx / CheckoutPage.jsx / CustomCakePage.jsx / TrackOrderPage.jsx
        └── admin/                    # AdminLayout, Overview, Catalog, Operations
```

---

## Author

Crafted with love by **[ramya31g](https://github.com/ramya31g)**

If you enjoyed **BiteBliss**, consider giving the repository a ⭐ star!

<div align="center">
  <sub>© 2026 BiteBliss Artisan Bakery · A Little Bite, A Lot of Bliss! 🧁</sub>
</div>
