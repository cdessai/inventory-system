# Grocery Store Inventory Management System

Full-stack inventory management for a grocery store: Admin, POS (checkout), and Reports, built on Next.js + NestJS + PostgreSQL + Redis. Handles batch/expiry tracking with FEFO stock rotation, weight- and count-based products, Indian GST (HSN codes, CGST/SGST), and UPI checkout.

## Stack

- **apps/web** — Next.js 14 (App Router). Admin uses Server Components + Server Actions; POS uses client-side fetch for checkout interactivity; Reports are server-rendered.
- **apps/api** — NestJS REST API. Modules: Auth, Users, Suppliers, Products, Inventory, Purchases, Sales/POS, Reports.
- **packages/shared-types** — enums and DTO shapes shared by both apps.
- **PostgreSQL** — system of record (via Prisma).
- **Redis** — product lookup cache, live stock counters, low-stock alert set, refresh-token session tracking.

## Features

- **Products & Suppliers** — CRUD, categories, barcode/SKU lookup, per-product default supplier.
- **Batch & expiry tracking** — every unit of stock belongs to a `ProductBatch` with its own quantity and expiry date. Sales and manual stock-out adjustments deduct **FEFO** (earliest-expiry-first) across as many batches as needed; voids/refunds credit stock back into the exact original batches. Admin → **Expiring Soon** and per-product **Batches** views surface what's about to expire.
- **Weight- and count-based units** — `UnitOfMeasure` covers EACH/PACK/BOX (whole units) and KG/GRAM/LITRE/ML/DOZEN (fractional — e.g. 2.5kg of tomatoes or half a dozen eggs), with quantities stored as `Decimal(10,3)` throughout.
- **GST (HSN + CGST/SGST)** — every product carries an HSN code and a GST rate constrained to the four real slabs (0%, 5%, 18%, 40%). Sales compute tax per line, rounded to the paisa, then split evenly into CGST + SGST (no IGST — this is a single-store system with no inter-state/billing-address concept).
- **Purchases** — draft → order → receive workflow; receiving stock creates a batch with an optional batch number/expiry date. A one-click **"Generate Purchase Orders"** action on the Admin dashboard drafts POs (as DRAFT, for review) per supplier for everything currently below its reorder threshold.
- **POS / checkout** — barcode/SKU scan-to-add, cash/card/UPI/store-credit payment, a locally-generated UPI QR code for GPay/PhonePe-style payment, printable (~80mm) receipts.
- **Reports** — sales summary (with CGST/SGST breakdown), low-stock, purchase history, top products — each with CSV export.
- **Currency** — all amounts are in ₹ (rupees).

## Prerequisites

- Node.js 20+
- Docker (for local Postgres + Redis)

See [SETUP.md](SETUP.md) for step-by-step OS-specific instructions (Ubuntu, macOS, Windows).

## First-time setup

```bash
npm install
docker compose up -d                      # starts Postgres (5432) and Redis (6379)
npm run build -w packages/shared-types    # compiles shared types (needed by the API's plain tsc build)
npm run db:migrate                        # applies Prisma migrations
npm run db:seed                           # seeds an Admin/Manager/Cashier user + sample catalog
```

Seeded logins (all under `apps/api/prisma/seed.ts`):

| Role    | Email                  | Password      |
|---------|------------------------|---------------|
| Admin   | admin@grocery.test     | Admin123!     |
| Manager | manager@grocery.test   | Manager123!   |
| Cashier | cashier@grocery.test   | Cashier123!   |

The seed catalog spans all four GST slabs and includes a two-batch product (bananas, two different expiry dates) so FEFO deduction is demoable immediately.

## Running locally

```bash
npm run dev
```

This runs `turbo run dev`, which builds `shared-types` first (via the `dev` task's `dependsOn: ["^build"]`), then starts:

- API at http://localhost:3001
- Web at http://localhost:3000

Sign in at http://localhost:3000/login — Admin/Manager land in `/admin`, Cashier lands in `/pos`.

## Environment files

Copy `.env.example` → `.env` in `apps/api` and `.env.example` → `.env.local` in `apps/web` (already done for local dev; review before deploying).

`apps/web`'s env also sets the UPI QR code's merchant details — update these to a real UPI ID before using the QR code for anything other than a demo:

```
NEXT_PUBLIC_UPI_VPA="grocerystore@upi"
NEXT_PUBLIC_STORE_NAME="Grocery Store"
```

## Key architectural notes

- **Stock mutation chokepoint**: every stock change goes through `InventoryService`'s transactional primitives — `receiveIntoBatch()` (stock-in: purchase receipt, positive adjustment, new-product opening balance) creates a `ProductBatch` row and applies the movement; `applyFEFOMovement()` (stock-out: sale, negative adjustment) locks candidate batches, deducts earliest-expiry-first across as many as needed, and can produce more than one `StockMovement` row per call; `reverseSaleLine()` (void/refund) replays a sale line's original movements negated, crediting back into the exact batches they came from. All three funnel through the single low-level `applyMovement()` primitive, which maintains the `Inventory.quantityOnHand` aggregate and writes the append-only `StockMovement` audit row inside the caller's own transaction. Redis cache invalidation and low-stock alerts are decoupled side effects fired via an `inventory.movement` event after the transaction commits.
- **GST computation**: `SalesService.create()` rounds each line's tax to 2dp before splitting it evenly into `cgstAmount`/`sgstAmount` (the SGST side absorbs any 1-paisa rounding remainder so the two always sum exactly to that line's tax) — matching how real Indian invoices reconcile, rather than rounding once on the aggregate.
- **Auth**: JWT access (15m) + refresh (7d) tokens as httpOnly cookies. Refresh sessions are tracked in Redis (`session:refresh:{userId}:{jti}`) so logout/revocation doesn't depend on the JWT alone.
- **Roles**: ADMIN, MANAGER, CASHIER — enforced by a global `RolesGuard` reading `@Roles()` metadata on each endpoint, mirrored by role checks in the Next.js area layouts (`app/admin`, `app/pos`, `app/reports`).

## Useful commands

```bash
npm run build          # production build of all apps (turbo)
npm run lint           # lint all apps
npm run db:studio      # Prisma Studio (inspect the DB)
docker compose down    # stop Postgres/Redis (add -v to also wipe volumes)
```
# inventory-system
