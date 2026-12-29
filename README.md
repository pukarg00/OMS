# Enquiry Manager

A full-stack web application for capturing customer enquiries from a public website form and managing follow-ups inside a JWT-protected admin dashboard.

Built with **React + Vite + TypeScript + Tailwind CSS** (`client/`), **Node.js + Express + TypeScript** (`server/`), and **PostgreSQL** (`pg`).

---

## Features

- **Public enquiry form (`/`)** — No login required. Collects name, phone, email (optional), service, and message with live inline validation, clear success/error feedback, and a reference number on submission.
- **Forced initial status** — Every new enquiry is saved as `New` in the database, even if a client sends another status in the request payload.
- **Admin authentication (`/admin/login`)** — JWT-based login with `bcryptjs` password hashing. No public sign-up endpoint or UI exists; the admin account is created by the seed script. Protected React routes and backend APIs reject unauthenticated requests with `401`.
- **Database-powered list, search, filter & pagination (`/admin`)** — Ordered newest first (`created_at DESC, id DESC`), searchable by name or phone (`ILIKE`), filterable by status (`All`, `New`, `Contacted`, `Won`, `Lost`), and paginated at **10 per page** in PostgreSQL (`LIMIT`/`OFFSET`).
- **Summary KPI strip** — Displays total enquiries and counts per status (`New`, `Contacted`, `Won`, `Lost`) computed via a single PostgreSQL `COUNT(*) FILTER` query. Clicking any card filters the list.
- **Enquiry detail page (`/admin/enquiries/:id`)** — View full enquiry details, click-to-call/email links, change status (`New`, `Contacted`, `Won`, `Lost`), and add timestamped follow-up notes.
- **Delete with confirmation** — Accessible confirmation modal before permanently deleting an enquiry (and cascade-deleting its notes).
- **Responsive UI** — Mobile-friendly layouts with stacked cards on small screens and a clean table on desktop, plus loading, empty, and error states throughout.

---

## Project Structure

```text
.
├── client/                  # React + Vite + TypeScript + Tailwind CSS
│   ├── .env.example
│   └── src/
│       ├── api/             # Typed fetch wrapper & API modules
│       ├── components/      # ProtectedRoute, AdminNavbar, StatusBadge, ConfirmDeleteModal
│       ├── context/         # AuthContext (JWT storage & session check)
│       ├── pages/           # PublicEnquiryPage, AdminLoginPage, Dashboard, Detail, 404
│       └── utils/           # Validation & date/phone formatting helpers
├── server/                  # Express + TypeScript + PostgreSQL
│   ├── .env.example
│   └── src/
│       ├── config/          # Environment loading & validation
│       ├── db/              # Pool, schema.sql, init.ts, idempotent seed.ts
│       ├── middleware/      # JWT requireAuth middleware & central error handler
│       ├── routes/          # /api/auth and /api/enquiries route handlers
│       └── utils/           # Zod validation schemas & ID parsing
├── package.json             # Root convenience scripts
└── README.md
```

---

## Setup Steps

### Prerequisites

- **Node.js** 18+ (tested with v22)
- **PostgreSQL** 13+ (local instance or a hosted database such as Neon, Supabase, or Render)

### 1. Install dependencies

From the repository root:

```bash
cd server && npm install
cd ../client && npm install
cd ..
```

### 2. Configure environment variables

Copy the example env files (never commit real `.env` files):

```bash
# PowerShell (Windows)
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env

# macOS / Linux
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Update `server/.env` with your PostgreSQL `DATABASE_URL` and a strong random `JWT_SECRET`.

### 3. Create the database

If using a local PostgreSQL server, create the database first:

```sql
CREATE DATABASE enquiry_manager;
```

### 4. Initialize tables and seed sample data

The seed script automatically runs `schema.sql`, creates/updates the admin account, and inserts **14 sample enquiries** (across all 4 statuses with sample follow-up notes) if the `enquiries` table is empty:

```bash
npm run seed
```

To initialize the schema without seeding sample data:

```bash
npm run db:init
```

### 5. Run the application in development

Open two terminals from the repository root:

```bash
# Terminal 1 — Backend (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend (http://localhost:5173)
npm run dev:client
```

In development, Vite proxies `/api` requests to `http://localhost:5000`.

### 6. Production build

```bash
npm run build
```

To start the compiled backend after building:

```bash
npm --prefix server start
```

---

## Environment Variables

### Backend (`server/.env`)

| Variable | Required | Default (dev) | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Port the Express server listens on |
| `NODE_ENV` | No | `development` | `development` or `production` |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed frontend origin for CORS |
| `DATABASE_URL` | Yes | Local Postgres example | PostgreSQL connection URI |
| `DATABASE_SSL` | No | `false` | Set `true` if your cloud DB requires SSL without `sslmode=require` |
| `JWT_SECRET` | Yes | Dev placeholder | Secret key used to sign/verify JWTs (use 32+ random chars in prod) |
| `JWT_EXPIRES_IN` | No | `8h` | JWT expiry duration |
| `ADMIN_NAME` | No | `Admin Staff` | Display name for the seeded admin account |
| `ADMIN_EMAIL` | No | `admin@enquirymanager.local` | Login email for the seeded admin account |
| `ADMIN_PASSWORD` | No | `ChangeMe123!` | Password hashed with bcrypt and stored by the seed script |

### Frontend (`client/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | `/api` | Backend API base URL (e.g. `http://localhost:5000/api`) |

---

## Seed Command & Test Admin Login

Run from the repository root:

```bash
npm run seed
```

Default admin login (configured in `server/.env.example`):

- **Email:** `admin@enquirymanager.local`
- **Password:** `ChangeMe123!`

> Override `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env` before running `npm run seed` to use your own credentials.

---

## API Reference

All validation failures return `400`, missing/invalid JWT returns `401`, and missing enquiries/routes return `404`.

| Method | Endpoint | Auth | Status Codes | Description |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | Public | `200`, `503` | Server & database connectivity check |
| `POST` | `/api/auth/login` | Public | `200`, `400`, `401` | Authenticate admin and return JWT |
| `GET` | `/api/auth/me` | JWT | `200`, `401` | Return currently authenticated admin |
| `POST` | `/api/enquiries` | Public | `201`, `400` | Submit new enquiry (always stored as `New`) |
| `GET` | `/api/enquiries/summary` | JWT | `200`, `401` | Total count and count per status |
| `GET` | `/api/enquiries` | JWT | `200`, `400`, `401` | List enquiries (`?search=&status=&page=1&limit=10`) |
| `GET` | `/api/enquiries/:id` | JWT | `200`, `400`, `401`, `404` | Get enquiry detail with notes |
| `PATCH` | `/api/enquiries/:id/status` | JWT | `200`, `400`, `401`, `404` | Update status (`New`, `Contacted`, `Won`, `Lost`) |
| `POST` | `/api/enquiries/:id/notes` | JWT | `201`, `400`, `401`, `404` | Add timestamped follow-up note |
| `DELETE` | `/api/enquiries/:id` | JWT | `200`, `400`, `401`, `404` | Delete enquiry and its notes |

### Validation Rules

- **Phone:** Must be exactly 10 digits and start with `97` or `98` (`/^(97|98)\d{8}$/`), enforced on the frontend, backend (Zod), and database (`CHECK` constraint).
- **Name:** Required, 2–120 characters.
- **Email:** Optional; validated if provided.
- **Service:** Required, 2–120 characters.
- **Message:** Required, 10–2000 characters.
- **Initial status:** Always forced to `New` server-side on `POST /api/enquiries`.

---

## Key Security Decisions

- Parameterized SQL queries (`$1`, `$2`, ...) everywhere to prevent SQL injection, plus escaping `%`, `_`, and `\` in `ILIKE` searches.
- Password hashing with `bcryptjs` (cost factor 12) and constant-error `401` login response.
- JWT verification middleware confirms both signature/expiry and that the admin account still exists in PostgreSQL.
- `helmet` HTTP security headers, origin-restricted CORS (`CLIENT_URL`), and JSON body size limit (`100kb`).
- No public admin registration route or UI.
- Secrets stay in `.env`; only `.env.example` files are committed.

---

## Unfinished / Notes

- **Live PostgreSQL end-to-end verification:** PostgreSQL was not installed or running in the development environment where the code was built. TypeScript typechecks, production builds (`server` and `client`), and 14 API smoke tests covering `400` validation, `401` JWT protection, and `404` routing all passed. Configure `DATABASE_URL` in `server/.env`, run `npm run seed`, and smoke-test the full database flow (form submission, login, search/filter/pagination, status change, notes, delete) in the browser and Postman before submission.
- **Optional future enhancements:** Export filtered enquiries to CSV, email notification when a new enquiry arrives, and automated integration tests (e.g. Vitest + Supertest).
