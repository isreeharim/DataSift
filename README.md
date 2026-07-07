# DataSift — AI-powered API Data Extractor

Connect to any REST API, fetch the JSON, **visually select only the fields you need**,
rename and flatten them, and export as JSON or CSV. DataSift is not an API testing tool —
it's a JSON extraction and transformation platform that turns noisy API responses into
exactly the data you want.

Built as a production-ready MVP with a premium SaaS UI (inspired by Linear / Vercel / Stripe).

---

## ✨ Features

- **Auth** — register, login, JWT sessions, profile & password management, delete account
- **Request builder** — URL, method (GET/POST/PUT/PATCH/DELETE), dynamic headers & query
  params, Bearer / API Key / Basic auth, Monaco JSON body editor
- **Backend proxy** — requests run server-side (no CORS pain, credentials stay off the client,
  SSRF-guarded against private/loopback targets)
- **Interactive JSON viewer** — typed, searchable, expand/collapse, copy any value
- **Field extraction engine** — checkbox tree with select-all/none, search, and
  "select entire object"; full support for nested objects and arrays (`orders[].price`)
- **Transform** — rename fields, flatten nested JSON (`dot` or `shallow` mode)
- **Export** — download JSON / CSV or copy to clipboard (XML & Excel are scaffolded)
- **Templates** — save reusable extraction recipes (fields + renames + flatten + request)
- **History** — auto-logged requests with retry, duplicate, favorite, delete
- **Analytics dashboard** — totals, success/fail, templates, exports, avg response time
- **Settings** — light / dark / system theme, API timeout, language, danger zone
- **Polish** — Framer Motion transitions, skeletons, toasts, responsive, accessible

---

## 🧱 Tech stack

| Layer     | Tech |
|-----------|------|
| Frontend  | React 18, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, Axios, Framer Motion, Monaco Editor |
| Backend   | Node.js, Express, MongoDB Atlas, Mongoose, JWT, bcrypt, Zod, Helmet, rate-limit |
| Deploy    | Frontend → Vercel · Backend → Render · DB → MongoDB Atlas |

Monorepo via npm workspaces: [`server/`](./server) and [`client/`](./client).

---

## 🚀 Getting started

### Prerequisites
- Node.js **18+**
- A **MongoDB Atlas** connection string (free tier works) — https://www.mongodb.com/atlas

### 1. Install
```bash
npm install            # installs both workspaces
```

### 2. Configure the backend
```bash
cp server/.env.example server/.env
```
Edit `server/.env` and set at least:
- `MONGO_URI` — your Atlas connection string
- `JWT_SECRET` — any long random string

### 3. (Optional) configure the frontend
Local dev needs no frontend env — Vite proxies `/api` to `http://localhost:5000`.
For production set `client/.env` → `VITE_API_URL=https://<your-backend>/api`.

### 4. Run everything
```bash
npm run dev            # backend (:5000) + frontend (:5173) together
```
Open **http://localhost:5173**, create an account, and start extracting.

Run individually if you prefer:
```bash
npm run dev:server
npm run dev:client
```

---

## 🧪 Tests

The extraction engine (the core) is covered by unit tests:
```bash
npm test               # runs client Vitest suite (engine select/rename/flatten/CSV)
```

---

## 🔌 API overview

Base URL: `/api`

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Login, returns JWT |
| GET | `/auth/me` | Current user |
| PATCH | `/auth/profile` | Update name/email/settings |
| PATCH | `/auth/password` | Change password |
| DELETE | `/auth/account` | Delete account + all data |
| POST | `/proxy/fetch` | Execute an external API request (SSRF-guarded) |
| GET/POST | `/templates` | List / create templates |
| GET/PATCH/DELETE | `/templates/:id` | Read / update / delete |
| GET | `/history` | List request history (`?favorite=true`) |
| DELETE | `/history` · `/history/:id` | Clear / delete |
| PATCH | `/history/:id/favorite` | Toggle favorite |
| POST | `/history/:id/duplicate` | Duplicate a request |
| GET | `/analytics/summary` | Dashboard metrics |
| GET/POST | `/analytics/exports` | Export log |

All routes except register/login require `Authorization: Bearer <token>`.

---

## 🧠 The extraction engine

`client/src/features/extraction/engine.ts` is pure and framework-free:

- `buildFieldTree(json)` → checkbox-tree nodes with dot/`[]` paths
- `extractSelected(json, paths)` → pruned copy keeping only selected leaf paths
- `applyTransform(pruned, { flattenMode, renames })` → rename + flatten (`none`/`dot`/`shallow`)
- `toCSV(data)` → CSV string

Because selection is just a **list of leaf paths**, future AI natural-language selection
("extract the customer name, email, and latest order total") only needs to output that list —
no architectural change required.

---

## ☁️ Deployment

**Backend (Render)**
- Root dir: `server` · Build: `npm install` · Start: `npm start`
- Env vars: `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN=https://<your-vercel-app>`

**Frontend (Vercel)**
- Root dir: `client` · Build: `npm run build` · Output: `dist`
- Env var: `VITE_API_URL=https://<your-render-service>/api`

**Database:** create a free MongoDB Atlas cluster and whitelist Render's IPs (or `0.0.0.0/0`
for testing), then use its connection string as `MONGO_URI`.

---

## 🔐 Security

JWT auth · bcrypt password hashing · Helmet · CORS allowlist · per-route rate limiting ·
Zod input validation · Mongo sanitization · SSRF guard on the proxy · secrets via env vars.

---

## 🗺️ Future-ready (scaffolded, not blocking)

XML & Excel export, i18n language switching, drag-resizable panels, and **AI
natural-language field selection** all slot into the existing architecture.
