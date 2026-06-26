# FinSight — AI-Powered Financial Forecaster

A production-grade SaaS application that calculates Break-Even Points, ROI projections,
and Cash Flow analysis from business financial inputs. Built as a full-stack portfolio
project demonstrating enterprise architecture patterns.

**Stack:** React · TypeScript · Tailwind CSS · Node.js · Express · PostgreSQL · Prisma · Docker

---

## Quick Start

### Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | 18+ | Runtime for both servers |
| npm | 9+ | Package management |
| Docker Desktop | Latest | Runs the PostgreSQL database |

### 1 — Clone and install all dependencies

```bash
git clone <your-repo-url>
cd System_Financial

npm install
```

> `npm install` at the root automatically runs `npm install` inside both
> `backend/` and `frontend/` via the `postinstall` lifecycle hook.
> You do **not** need to `cd` into each directory manually.

### 2 — Configure environment variables

```bash
# Copy the template to create your local backend config
cp backend/.env.example backend/.env
```

The default values in `backend/.env` work out of the box with the Docker setup below.
No edits needed for local development.

### 3 — Start the PostgreSQL database

```bash
docker compose -f backend/docker-compose.yml up -d
```

Verify the containers are healthy:

```bash
docker compose -f backend/docker-compose.yml ps
```

You should see both `financial_forecaster_db` and `financial_forecaster_pgadmin` as `healthy`.

### 4 — Initialize the database schema

```bash
npm run db:generate   # Generate the Prisma TypeScript client
npm run db:migrate    # Apply migrations (creates the tables)
```

When prompted for a migration name, type `init`.

### 5 — Run both servers with one command

```bash
npm run dev
```

| Service | URL |
|---------|-----|
| Frontend (React + Vite) | http://localhost:5173 |
| Backend API (Express) | http://localhost:3001 |
| API Health Check | http://localhost:3001/api/v1/health |
| pgAdmin (DB GUI) | http://localhost:5050 |

> **pgAdmin credentials:** `admin@forecaster.dev` / `admin`
> To connect pgAdmin to the database: host = `postgres`, port = `5432`,
> credentials from `backend/.env`.

---

## Project Structure

```
System_Financial/
├── package.json            ← Root orchestrator (concurrently + shared scripts)
│
├── backend/                ← Node.js + Express + TypeScript API
│   ├── docker-compose.yml  ← PostgreSQL + pgAdmin containers
│   ├── prisma/
│   │   └── schema.prisma   ← Database schema (single source of truth)
│   └── src/
│       ├── server.ts       ← Entry point + graceful shutdown
│       ├── app.ts          ← Express app factory (middleware, routes)
│       ├── controllers/    ← HTTP layer (reads req, writes res)
│       ├── services/       ← Business logic (BEP math, DB writes)
│       ├── middleware/     ← Validation (Zod) + global error handler
│       └── routes/         ← Route definitions (wiring only)
│
└── frontend/               ← React + Vite + TypeScript SPA
    ├── vite.config.ts      ← Dev proxy: /api → localhost:3001
    └── src/
        ├── api/            ← Axios instance + typed API functions
        ├── hooks/          ← useProjectionForm (all form + API logic)
        ├── components/     ← UI primitives + feature components
        ├── pages/          ← Dashboard (composition only, no logic)
        └── types/          ← Shared TypeScript interfaces
```

---

## How the Dev Proxy Works

```
Browser (port 5173)
    │
    │  POST /api/v1/calculate        ← same-origin, no CORS
    ▼
Vite Dev Server (port 5173)
    │
    │  sees /api/* → forwards to backend
    ▼
Express API (port 3001)             ← receives the request
    │
    ▼
PostgreSQL (Docker, port 5432)
```

The Vite server acts as a **reverse proxy** for any request starting with `/api`.
From the browser's perspective it's talking to port 5173 the whole time — same origin,
no CORS preflight, no browser security restrictions.

In **production**, replace this with either:
- An **nginx** reverse proxy routing `/api` to the backend container
- Setting `VITE_API_BASE_URL=https://api.yourdomain.com` in your deployment
  environment (the backend must then set appropriate CORS headers)

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `development` | Runtime environment |
| `PORT` | `3001` | Express server port |
| `DATABASE_URL` | see `.env.example` | PostgreSQL connection string (Prisma reads this) |
| `POSTGRES_USER` | `forecaster_user` | DB username |
| `POSTGRES_PASSWORD` | `supersecret` | DB password — **change in production** |
| `POSTGRES_DB` | `financial_forecaster_dev` | Database name |
| `ALLOWED_ORIGINS` | `http://localhost:5173` | Comma-separated CORS-allowed frontend origins |

### Frontend (`frontend/.env.local`, optional)

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE_URL` | *(empty)* | API base URL. Empty = use Vite proxy. Set to your production API URL for deployments. |
| `BACKEND_URL` | `http://localhost:3001` | Vite proxy target. Override to point at a remote dev/staging backend. |

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/v1/health` | Health check — returns server status and uptime |
| `POST` | `/api/v1/calculate` | Run a BEP calculation and save the result |
| `GET` | `/api/v1/projects/:id/projections` | Retrieve all projections for a project |

### POST `/api/v1/calculate` — Request Body

```json
{
  "projectName": "Coffee Shop Q3",
  "description": "Conservative scenario",
  "initialCapital": 50000,
  "fixedCosts": 8000,
  "variableCostPerUnit": 3.50,
  "pricePerUnit": 7.00,
  "projectedUnits": 500
}
```

### POST `/api/v1/calculate` — Response

```json
{
  "success": true,
  "data": {
    "id": "clzx9ab...",
    "project": { "id": "...", "name": "Coffee Shop Q3" },
    "inputs": { "initialCapital": 50000, "fixedCosts": 8000, "..." : "..." },
    "results": {
      "contributionMargin": 3.50,
      "bepUnits": 2285.71,
      "bepRevenue": 16000.0,
      "projectedRevenue": 3500.0,
      "projectedProfit": -6750.0,
      "roi": -13.5
    }
  }
}
```

---

## Available Scripts (run from root)

```bash
npm run dev              # Start both servers concurrently
npm run build            # Production build (backend + frontend)

npm run db:generate      # Regenerate Prisma client after schema changes
npm run db:migrate       # Create and apply a new migration
npm run db:push          # Push schema without creating a migration file (prototyping)
npm run db:studio        # Open Prisma Studio GUI at http://localhost:5555
npm run db:reset         # Drop and recreate the database (destructive!)
```

---

## Tech Decisions Worth Knowing

| Decision | Alternative Considered | Why This |
|----------|----------------------|---------|
| Prisma ORM | Knex, Drizzle | Type-safe client generated from schema; Studio GUI; migration-first |
| Zod validation | Joi, express-validator | Schema = TS type + runtime validation in one; best-in-class TS integration |
| `concurrently` | `npm-run-all`, Turborepo | Minimal setup for two-service dev; labeled colored output; cross-platform |
| Custom React hook | Redux, Zustand, react-hook-form | Single-feature local state; demonstrates the underlying mechanism |
| cuid() IDs | auto-increment integers | URL-safe; doesn't expose row counts; globally unique across services |
| Vite proxy | Webpack proxy, custom CORS setup | Zero config; no browser security restrictions; mirrors nginx production pattern |
