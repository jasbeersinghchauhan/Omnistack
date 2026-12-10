# Quickfind

**Hyperlocal Product Discovery Platform with Inventory Confidence Ranking**

Quickfind helps shoppers find products currently in stock at nearby physical stores while preventing wasted trips caused by stale or inaccurate inventory listings. Every store listing is ranked using a dynamic **Inventory Confidence Score (ICS)** that combines store reliability with category-aware non-linear freshness decay, alongside PostGIS radius search and real-time store open/closed status.

---

## Key Features

- **Hyperlocal Spatial Discovery:** Radius-based product search powered by PostgreSQL + PostGIS (`ST_DWithin` and `ST_Distance`), supporting GPS coordinates, location presets, and 10-character DIGIPIN store addressing.
- **Inventory Confidence Score (ICS) Engine:**
  - Calculates real-time listing reliability from seller confidence (initialized at `75%`) and non-linear Weibull freshness decay tailored to each product category's shelf life (e.g., `6h` for Fresh Vegetables & Fruits vs. `336h` for Books & Stationery).
  - Automatically filters out closed stores, zero-stock items, and listings whose confidence score falls below `25%`.
  - Background worker periodically recalculates confidence scores every 15 minutes and invalidates stale search caches.
- **Role-Based Dashboards:**
  - **Customer (`/discover`):** Search nearby inventory, filter by category and radius, inspect store details, and view live ICS and freshness breakdowns.
  - **Seller (`/seller`):** Onboard physical stores with DIGIPIN and GPS coordinates, toggle live Open/Closed store presence, manage inventory prices/quantities, confirm stock freshness with one click, view stock/price change audit logs, and request new catalog items.
  - **Admin (`/admin`):** Manage centralized product categories (with custom decay half-lives) and standardized products, review seller catalog addition requests, verify stores, and trigger on-demand confidence score recalculations.
- **Authentication & Audit Trail:**
  - JWT authentication with Valkey-backed single-use refresh token rotation, email verification, and password reset flows.
  - Database trigger (`trg_seller_product_audit`) automatically records old and new JSONB snapshots of every inventory price or stock change along with the user who made the update.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router v7, Axios, Lucide Icons |
| **Backend** | Node.js (ESM), Express.js, Passport-JWT, bcrypt, BullMQ |
| **Database** | PostgreSQL with PostGIS extension (`pg` connection pool, SQL migrations & triggers) |
| **In-Memory Store & Queue** | Valkey (`iovalkey`) for refresh token rotation, search caching, and BullMQ background jobs |
| **Email & Deployment** | Brevo API (`nodemailer-brevo-transport`), Netlify (Frontend), Render (Backend), Neon (PostgreSQL), Valkey Cloud |

---

## Inventory Confidence Score (ICS) Model

To reflect real-world retail stock behavior—where confidence remains high shortly after verification and drops faster as records age—freshness follows a Weibull decay curve ($k = 1.5$) governed by each category's half-life ($H_{\text{category}}$):

$$\text{Freshness}(t) = \exp\left(-\ln(2) \cdot \left(\frac{t}{H_{\text{category}}}\right)^{1.5}\right)$$

$$\text{ICS}(t) = \text{ROUND}\big(C_{\text{seller}} \times \text{Freshness}(t)\big)$$

- **$t$:** Hours elapsed since `last_verified_at`.
- **$H_{\text{category}}$:** Category-specific decay half-life in hours.
- **$C_{\text{seller}}$:** Store reliability score (starts at `75.00%`).
- **Visibility Threshold:** Listings with `stock_quantity = 0`, `is_open = FALSE`, or `ICS < 25` are excluded from discovery results.

---

## Project Structure

```text
quickfind/
├── backend/
│   ├── database/                 # SQL schemas, PostGIS setup & ICS/catalog migrations
│   ├── src/
│   │   ├── config/               # PostgreSQL pool & Passport JWT strategy
│   │   ├── infrastructure/       # Valkey client, cache service & BullMQ queues/workers
│   │   ├── modules/
│   │   │   ├── auth/             # Registration, login, email verification & token refresh
│   │   │   ├── categories/       # Product categories & decay half-life rules
│   │   │   ├── products/         # Centralized standardized product catalog
│   │   │   ├── catalog-requests/ # Seller catalog submissions & admin approval workflow
│   │   │   ├── sellers/          # Store onboarding, DIGIPIN, presence & verification
│   │   │   ├── inventory/        # Store stock CRUD, freshness confirmation & audit history
│   │   │   ├── ics/              # Weibull freshness decay & score recalculation service
│   │   │   └── discovery/        # PostGIS spatial search & public store profiles
│   │   ├── shared/               # RBAC permissions, middlewares & Brevo email service
│   │   ├── app.js                # Express app & route mounting
│   │   └── server.js             # HTTP server, Valkey & BullMQ worker lifecycle
│   └── tests/                    # Jest integration test suites
└── frontend/
    ├── public/                   # Static assets & SPA redirect rules
    └── src/
        ├── api/                  # Versioned Axios clients (/api/v1) & token refresh interceptor
        ├── components/           # Navbar, AuthLayout, ProtectedRoute, IcsBadge & modals
        ├── context/              # AuthContext session & role management
        └── pages/                # DiscoverPage, SellerDashboard, AdminDashboard & Auth pages
```

---

## Getting Started

### Prerequisites

- **Node.js** v20+
- **PostgreSQL** v15+ with the **PostGIS** extension enabled
- **Valkey** (or Redis-compatible instance)

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd omnistack
```

### 2. Configure & Start the Backend

```bash
cd backend
npm install
```

Create a `backend/.env` file:

```env
PORT=3000
NODE_ENV=development
DATABASE_URL=postgresql://user:password@localhost:5432/quickfind
VALKEY_URI=redis://localhost:6379
REDIS_URL=redis://localhost:6379
JWT_SECRET=replace-with-a-strong-random-secret
FRONTEND_URL=http://localhost:5173

# Email verification & password reset (Brevo)
EMAIL_USER=your-verified-sender@example.com
BREVO_API_KEY=your-brevo-api-key
# Optional for local dev without sending emails:
# DISABLE_EMAIL=true
```

Run the SQL migrations in `backend/database/` against your PostgreSQL database, then start the API and background worker:

```bash
npm run dev
```

### 3. Configure & Start the Frontend

```bash
cd ../frontend
npm install
```

Create a `frontend/.env` file:

```env
VITE_API_URL=http://localhost:3000
```

Start the Vite development server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Core API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new customer/seller account |
| `POST` | `/auth/login` | Public | Authenticate and issue JWT + refresh token |
| `POST` | `/auth/refresh` | Public | Rotate single-use Valkey refresh token |
| `GET` | `/discovery/search` | Public | Search nearby in-stock products ranked by ICS and distance |
| `GET` | `/discovery/stores/:sellerId` | Public | Fetch public store profile, DIGIPIN, and live inventory |
| `POST` | `/discovery/recalculate-ics` | Admin | Enqueue immediate ICS recalculation across all inventory |
| `GET` | `/categories` | Public | List product categories and freshness half-lives |
| `GET` | `/products` | Public | Browse centralized product catalog |
| `POST` | `/catalog-requests` | Seller | Submit a new category or product addition request |
| `PATCH` | `/catalog-requests/:id/review` | Admin | Approve or reject a seller catalog request |
| `POST` | `/sellers/onboard` | Authenticated | Register a physical store with DIGIPIN and coordinates |
| `PATCH` | `/sellers/me/presence` | Seller | Toggle store Open/Closed visibility |
| `GET` | `/inventory/me` | Seller | View current store inventory and ICS scores |
| `POST` | `/inventory/:id/confirm` | Seller | Re-verify stock freshness and reset decay timer |
| `GET` | `/inventory/:id/history` | Seller | View audited price and stock modification history |

---

## Roadmap

- [x] **Authentication & RBAC:** JWT login, email verification, password reset, Valkey token rotation, and role permissions.
- [x] **Spatial Database & Audit Schema:** PostGIS store coordinates, DIGIPIN indexing, category half-lives, and inventory audit triggers.
- [x] **Catalog, Seller & Inventory APIs:** Standardized catalog CRUD, seller approval queue, store presence, and audited stock management.
- [x] **ICS Engine & Discovery API:** Non-linear Weibull decay calculation, BullMQ periodic worker, and PostGIS radius search.
- [x] **Web Application & Live Deployment:** Customer Discovery, Seller Hub, and Admin Dashboard deployed on Netlify and Render.
- [ ] **Interactive Store Map:** OpenStreetMap / Leaflet integration on the discovery page with clickable store pins.
- [ ] **Upgraded Seller Verification & Dynamic Trust:** Storefront proof/document verification workflow and automated seller reliability adjustments based on verification consistency.
- [ ] **Smart Catalog & Search Assistance:** Duplicate detection for seller catalog requests and natural-language intent search for shoppers.
- [ ] **Expanded Test Coverage:** Integration test suites for ICS decay calculations, seller verification, and PostGIS spatial queries.