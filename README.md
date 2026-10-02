# EcoMarket Pro 🌱

An eco-friendly e-commerce marketplace built with the **MERN stack** (MongoDB,
Express, React, Node.js) and **Stripe** payments. Shop organic groceries,
reusable essentials, and low-waste home goods — every product shows its eco
impact (badges + estimated CO₂ savings) before you buy.

## Features

- **Storefront** — product grid with text search, category filter, price
  sorting, and pagination; product detail pages with eco-impact panel
- **Authentication** — JWT register/login, persisted sessions, protected
  checkout and order-history routes, admin role for catalog management
- **Catalog API** — full-text search, category/price filters, sorting,
  pagination; admin create/update/soft-delete
- **Cart** — per-user persisted cart (add, update quantity, remove, clear)
  with live subtotals
- **Checkout** — Stripe PaymentIntents + Stripe Elements (test mode); order
  is created only after the payment succeeds, stock is decremented, cart is
  cleared, and confirm is idempotent per PaymentIntent
- **Order history** — item snapshots, totals, and payment status
- **Hardening** — request validation, rate limiting on auth/checkout, helmet,
  CORS, central error handler
- **Tests & CI** — 35 backend integration tests (supertest +
  mongodb-memory-server), frontend vitest smoke tests, GitHub Actions CI

## Tech stack

| Layer    | Tech                                              |
|----------|---------------------------------------------------|
| Frontend | React 18, Vite, React Router, Axios, Stripe Elements |
| Backend  | Node.js, Express 4, Mongoose, JWT, bcrypt         |
| Payments | Stripe SDK (PaymentIntents) with a zero-setup stub mode |
| Database | MongoDB                                           |
| DevOps   | Docker + docker-compose, GitHub Actions CI        |

## Architecture

```
┌──────────────┐        HTTPS/JSON         ┌─────────────────────────┐
│  React SPA   │ ───────────────────────▶ │  Express API (:5000)    │
│  (Vite)      │ ◀─────────────────────── │  /api/auth              │
│              │        JWT (Bearer)       │  /api/products          │
│  Stripe      │                           │  /api/cart              │
│  Elements    │ ── PaymentIntent ────────▶│  /api/checkout ──┐      │
└──────────────┘    (client secret)        │  /api/orders   │      │
                                          └────────────────┼──────┘
                                                           │
                       ┌───────────────────┐               │  ┌──────────────┐
                       │  Stripe API       │◀──────────────┘  │  MongoDB     │
                       │  (test mode)      │  PaymentIntents  │  users       │
                       └───────────────────┘                 │  products    │
                                                             │  carts       │
                                                             │  orders      │
                                                             └──────────────┘
```

## Quickstart (local, no Stripe account needed)

```bash
# 1. Start MongoDB (or use the docker-compose stack below)
# 2. Backend
cd server
cp ../.env.example .env   # edit MONGO_URI / JWT_SECRET if needed
npm install
npm run seed              # 24 eco products (optional ADMIN_EMAIL/PASSWORD for an admin)
npm run dev               # http://localhost:5000

# 3. Frontend (new terminal)
cd client
cp ../.env.example .env   # VITE_API_URL defaults to http://localhost:5000/api
npm install
npm run dev               # http://localhost:5173
```

With no Stripe keys configured, the server runs in **stub mode**: PaymentIntents
are simulated in-memory, so the entire checkout flow works end-to-end locally
with zero setup.

## Full stack with Docker

```bash
cp .env.example .env   # set JWT_SECRET / STRIPE_SECRET_KEY if you have them
docker compose up --build
# API: http://localhost:5000   Client: http://localhost:5173
```

## Stripe test mode (real test charges)

1. Get test keys at <https://dashboard.stripe.com/test/apikeys>.
2. Server: set `STRIPE_SECRET_KEY=sk_test_...` (stub mode turns off
   automatically). Client: set `VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...` and
   rebuild.
3. Use these test cards at checkout:

| Card                | Result            |
|---------------------|-------------------|
| 4242 4242 4242 4242 | Success           |
| 4000 0000 0000 0002 | Declined          |
| 4000 0000 0000 3220 | Requires 3-D Secure |

Any future expiry date and any CVC work. **Never use a live (`sk_live_`) key
in this project.**

## Environment variables

| Var | Where | Default | Description |
|-----|-------|---------|-------------|
| `PORT` | server | `5000` | API port |
| `MONGO_URI` | server | `mongodb://localhost:27017/ecomarket-pro` | MongoDB connection string |
| `JWT_SECRET` | server | — (required in production) | Token signing secret |
| `JWT_EXPIRES_IN` | server | `7d` | Token lifetime |
| `STRIPE_SECRET_KEY` | server | `sk_test_placeholder` | Real `sk_test_…` key enables live test charges; placeholder = stub mode |
| `STRIPE_CURRENCY` | server | `usd` | Charge currency |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | server | — | Used by `npm run seed` to create an admin |
| `VITE_API_URL` | client | `http://localhost:5000/api` | Backend base URL |
| `VITE_STRIPE_PUBLISHABLE_KEY` | client | — (empty = demo notice) | Stripe `pk_test_…` key for Elements |

## API reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/health` | — | Health check |
| POST | `/api/auth/register` | — | Register (name, email, password ≥ 8) |
| POST | `/api/auth/login` | — | Login, returns JWT |
| GET | `/api/auth/me` | user | Current user |
| GET | `/api/products?q&category&sort&page&limit&minPrice&maxPrice` | — | Catalog with search/filter/sort/pagination |
| GET | `/api/products/:slug` | — | One product |
| POST / PUT / DELETE | `/api/products[/:id]` | admin | Manage catalog (delete is a soft delete) |
| GET | `/api/cart` | user | Cart with totals |
| POST | `/api/cart/items` | user | Add item `{productId, qty}` |
| PUT | `/api/cart/items/:productId` | user | Set quantity (0 removes) |
| DELETE | `/api/cart/items/:productId` | user | Remove item |
| DELETE | `/api/cart` | user | Clear cart |
| POST | `/api/checkout/payment-intent` | user | Price cart, create PaymentIntent |
| POST | `/api/checkout/confirm` | user | Verify payment, create order, clear cart |
| GET | `/api/orders` | user | Own orders (`?all=1` for admins) |
| GET | `/api/orders/:id` | user | One order (owner or admin) |
| PATCH | `/api/orders/:id/cancel` | admin | Cancel an unpaid order |

## Testing

```bash
cd server && npm test    # 35 integration tests (spins up in-memory MongoDB)
cd client && npm test    # vitest smoke tests
cd client && npm run build  # production build check
```

## Scope notes (honest limitations)

- Product images are locally generated SVG placeholders, not real photography.
- Shipping is a flat $4.99 and tax a flat 8% — no real shipping zones or tax
  provider integration.
- Payment confirmation uses a client-driven confirm endpoint; there is no
  Stripe webhook handler for asynchronous payment events (e.g. delayed 3-D
  Secure or bank redirects).
- No admin UI — admin catalog management is API-only.
- The storefront is English-only and USD-only.
- Any performance or business metrics on a résumé belong to real deployment
  data; this repo makes no claims about retention or conversion.
