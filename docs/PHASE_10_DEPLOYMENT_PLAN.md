# Phase 10 Deployment Plan — ShopAssist AI

> **Phase:** 10 of 10 (Deployment Preparation Only — Not Publicly Deployed)  
> **Date:** 2026-11-29  

---

## 1. Recommended Hosting Architecture

**Recommended:** **Single-Service Persistent Node.js Host** (e.g., Render Web Service, Railway, or Fly.io) serving:
- Express REST API (`/api/*`)
- Socket.IO WebSocket server (`/socket.io/*`)
- Built React/Vite static bundle (`client/dist` served by `server/server.js` when `NODE_ENV=production`)

### Why Single-Origin Persistent Node.js?
1. **Persistent Socket.IO:** Serverless platforms (such as Vercel Functions or AWS Lambda) do not support long-lived stateful Socket.IO WebSocket connections. A persistent Node.js process is required.
2. **Same-Origin Cookies:** `authController` issues HTTP-only JWT cookies with `sameSite: 'strict', secure: true` in production. Serving `client/dist` from the same Express origin avoids cross-origin cookie blocking in modern browsers.
3. **Zero CORS Friction:** API, WebSockets, and UI share the same HTTPS origin. (If split-origin hosting is ever used later, `VITE_API_URL` is supported in `client/src/api/axios.js` and `client/src/hooks/useSocket.js`.)

---

## 2. Required External Services

| Service | Purpose | Network / Configuration Requirement |
|---|---|---|
| **Node.js Runtime (≥ 18.0.0)** | Runs Express + Socket.IO + serves `client/dist` | Persistent process; WebSocket upgrade support enabled |
| **MongoDB Atlas** | Stores Users, Products, Knowledge, Orders, Conversations, Messages, Tickets | Configure Atlas **Network Access** to allow host egress IP (or `0.0.0.0/0` for dynamic PaaS IPs); enable TLS (`mongodb+srv://`) |
| **Google Gemini API** | `gemini-3-flash-preview` (chat + tools) & `gemini-embedding-001` (embeddings) | Server-side `GEMINI_API_KEY` only (never exposed to client) |

---

## 3. Environment Variables (Placeholders Only)

Set these in the hosting provider's secret/environment dashboard (never commit `.env` files):

| Variable | Example / Placeholder | Required |
|---|---|---|
| `NODE_ENV` | `production` | Yes |
| `PORT` | `5000` (or platform-injected `PORT`) | Yes |
| `MONGODB_URI` | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/shopassist?retryWrites=true&w=majority` | Yes |
| `JWT_SECRET` | `<64-char-random-hex-string>` | Yes |
| `JWT_EXPIRES_IN` | `7d` | Yes |
| `GEMINI_API_KEY` | `<your-gemini-api-key>` | Yes |
| `GEMINI_MODEL` | `gemini-3-flash-preview` | Optional |
| `GEMINI_EMBEDDING_MODEL` | `gemini-embedding-001` | Optional |
| `CLIENT_URL` | `https://your-shopassist-domain.com` | Yes (for CORS & Socket.IO origin) |
| `DEMO_USER_PASSWORD` | `<strong-demo-password>` | Optional (for seeding) |

---

## 4. Build, Seed & Start Commands

- **Install & Build:**
  ```bash
  npm install
  npm run build
  ```
  (`npm run build` runs `vite build` inside `client/`, outputting `client/dist/`.)
- **One-Time Database Seed (run against target Atlas cluster):**
  ```bash
  npm run seed --workspace=server
  npm run create-indexes --workspace=server
  ```
- **Start Production Server:**
  ```bash
  npm start
  ```
  (`npm start` runs `node server.js` inside `server/`.)
- **Health Check Endpoint:** `GET /api/health` → returns `{ "status": "ok" }` with `200 OK`.

---

## 5. Production Security Checklist

- `app.set('trust proxy', 1)` enabled when `NODE_ENV=production` so `express-rate-limit` and `req.secure` work behind PaaS reverse proxies.
- Helmet CSP enabled in production (`server/server.js`).
- HTTP-only cookies use `secure: true` and `sameSite: 'strict'` in production.
- `httpServer.requestTimeout = 30000` and `headersTimeout = 35000`.
- `promptGuard`, `sanitizeInput`, and `errorHandler` active.

---

## 6. Free-Tier & Operational Limitations

1. **Cold Starts & WebSocket Drops:** Free-tier PaaS instances (e.g., Render Free) sleep after inactivity, which drops active Socket.IO rooms and adds ~30–50s cold-start latency. Use an always-on tier for live demos.
2. **MongoDB Atlas Search Tier:** If the Atlas cluster is M0 and `$vectorSearch` indexes are unavailable, `vectorSearch.js` automatically falls back to in-memory cosine similarity over stored `gemini-embedding-001` vectors.
3. **Gemini API Quotas:** Free-tier Gemini keys have per-minute rate limits; `agentOrchestrator.js` catches API errors gracefully without crashing.
