# BiteBliss — A Little Bite, A Lot of Bliss! 🧁

A full-stack luxury Cake & Dessert E-Commerce Platform featuring:
1. **Customer Storefront** (React 19 + Vite + Tailwind CSS v4)
2. **Admin Dashboard** (Protected JWT + bcrypt backend management with Recharts analytics & CSV export)
3. **REST API & SQLite Database** (Express + built-in `node:sqlite` — zero external DB setup!)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
#    Copy .env.example to .env and fill in SMS (MSG91/Twilio) & Razorpay keys if desired.

# 3. Seed database (30 categories, 42 unique products, 4 coupons, sample orders, initial admin)
npm run seed

# 4. Build frontend for production
npm run build

# 5. Start full-stack app (serves API + storefront at http://localhost:5000)
npm start

# Or run frontend & backend in dev mode with hot reload:
npm run dev
```

## Official Logo Replacement
Every page (Navbar, Homepage, Login pages, Admin Dashboard, Footer, and Favicon) loads the single logo file at:
```
public/images/bitebliss-logo.jpg
```
To use your exact provided BiteBliss cupcake logo, simply overwrite `public/images/bitebliss-logo.jpg` (or update the path in `src/components/BrandLogo.jsx` and `index.html`).

## Environment Variables (`.env`)

### Admin Account (Seed Script)
- Never exposed in frontend code.
- Set `ADMIN_EMAIL`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` in `.env` before running `npm run seed`. If `ADMIN_PASSWORD` is left blank, the seed script generates a strong random password and prints it once in the terminal.

### Customer OTP Authentication
- `SMS_PROVIDER=msg91` — requires `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`
- `SMS_PROVIDER=twilio` — requires `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`
- `SMS_PROVIDER=console` — **development only** (prints random 6-digit OTP to server console; blocked in `NODE_ENV=production`). No hardcoded OTP is ever used.

### Razorpay Online Payments
- Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `.env`.
- Every payment is verified server-side via HMAC-SHA256 signature verification (`POST /api/orders/razorpay/verify`) before confirming an order.
- Cash on Delivery (COD) works immediately out of the box.

## Sample Coupons Seeded
- `BLISS20` — 20% off orders above ₹799 (up to ₹400)
- `SWEET150` — ₹150 off orders above ₹1,200
- `PINK10` — 10% off orders above ₹399 (up to ₹250)
- `WEDDING500` — ₹500 off orders above ₹2,999
