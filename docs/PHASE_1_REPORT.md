# Phase 1 Report — Project Scaffolding and Foundation

> **Phase:** 1 of 10  
> **Status:** ✅ Complete (pending Node.js installation)  
> **Date:** 2026-11-29  
> **Challenge:** India AI Open — AI Engineer Build Challenge  

---

## Phase Summary

Phase 1 objective was to create the monorepo structure, install dependencies, establish the development environment, and verify that the application skeleton starts successfully.

**Key finding:** Node.js is not installed on this machine. The complete source code has been written and all project files created. Installation of Node.js is required before `npm install` and `npm run dev` can be executed.

---

## Implementation Details

### What Was Accomplished

1. **Monorepo structure created** with npm workspaces (`/client` and `/server`)
2. **Express server entry point** (`server/server.js`) with full middleware stack
3. **MongoDB Atlas connection** (`server/config/db.js`) with retry and graceful shutdown
4. **Gemini API client** (`server/config/gemini.js`) with system prompt and lazy initialization
5. **All 6 Mongoose models** created with proper schemas, indexes, and security design
6. **JWT auth middleware** (`server/middleware/auth.js`) with cookie + header support
7. **Rate limiting middleware** with global, chat, and auth limiters
8. **Global error handler** that never exposes stack traces
9. **Input validation middleware** with Joi schemas
10. **Socket.IO service** for human-agent real-time chat
11. **Stub routes** for all 7 route modules (will be implemented in later phases)
12. **React application** scaffolded with Vite + Tailwind CSS
13. **All React pages** created: Login, Register, Chat, Dashboard
14. **All React components** created: chat UI, dashboard, layout, common
15. **Zustand stores** for auth and chat state
16. **Axios API client** with interceptors and credential handling
17. **Utility functions** for formatting dates and currency
18. **Configuration files:** `.gitignore`, `.env.example`, `README.md`
19. **MongoDB Atlas credentials** discovered and configured in `server/.env`
20. **Node.js installation guide** created as `SETUP_NODEJS.bat`

---

## Files Created

### Root Level
| File | Purpose |
|---|---|
| `package.json` | Monorepo root with npm workspaces |
| `.gitignore` | Excludes node_modules, .env, dist |
| `.env.example` | Template with all required env vars |
| `README.md` | Complete setup and demo documentation |
| `SETUP_NODEJS.bat` | Windows helper for Node.js installation |

### Server (`/server`)
| File | Purpose |
|---|---|
| `package.json` | Server dependencies (Express, Mongoose, Gemini, etc.) |
| `server.js` | Express + Socket.IO app entry point |
| `.env` | Environment variables (pre-configured with Atlas URI) |
| `config/db.js` | MongoDB Atlas connection with event handlers |
| `config/gemini.js` | Gemini API client + system prompt |
| `middleware/auth.js` | JWT verification middleware + role guard |
| `middleware/rateLimiter.js` | Global, chat, auth rate limiters |
| `middleware/errorHandler.js` | Global error handler (no stack traces) |
| `middleware/validateRequest.js` | Joi validation schemas |
| `models/User.js` | User schema (name, email, role, security) |
| `models/Conversation.js` | Conversation schema with status flow |
| `models/Message.js` | Message schema with grounding sources |
| `models/Product.js` | Product schema with embedding field |
| `models/Order.js` | Order schema with security indexes |
| `models/KnowledgeDocument.js` | Knowledge doc schema with chunks |
| `models/SupportTicket.js` | Ticket schema with priority mapping |
| `routes/auth.js` | Auth route stubs |
| `routes/chat.js` | Chat route stubs |
| `routes/orders.js` | Order route stubs |
| `routes/products.js` | Product route stubs |
| `routes/knowledge.js` | Knowledge route stubs |
| `routes/tickets.js` | Ticket route stubs |
| `routes/admin.js` | Admin route stubs |
| `services/socketService.js` | Socket.IO real-time event handlers |

### Client (`/client`)
| File | Purpose |
|---|---|
| `package.json` | React dependencies (Vite, Tailwind, Zustand, etc.) |
| `vite.config.js` | Vite + API proxy configuration |
| `tailwind.config.js` | Tailwind CSS with brand colors |
| `postcss.config.js` | PostCSS configuration |
| `index.html` | Root HTML template |
| `src/main.jsx` | React entry point |
| `src/App.jsx` | App router with protected routes |
| `src/index.css` | Global styles + Tailwind + chat bubble styles |
| `src/api/axios.js` | Axios instance with interceptors |
| `src/api/auth.js` | Auth API calls |
| `src/api/chat.js` | Chat API calls |
| `src/api/tickets.js` | Ticket API calls |
| `src/api/admin.js` | Admin API calls |
| `src/store/authStore.js` | Zustand auth store with persistence |
| `src/store/chatStore.js` | Zustand chat store |
| `src/pages/LoginPage.jsx` | Login page with demo credentials hint |
| `src/pages/RegisterPage.jsx` | Registration page |
| `src/pages/ChatPage.jsx` | Main customer chat page |
| `src/pages/DashboardPage.jsx` | Support agent dashboard |
| `src/components/chat/ChatWindow.jsx` | Message list renderer |
| `src/components/chat/MessageBubble.jsx` | Message bubble (user/AI/agent) |
| `src/components/chat/MessageInput.jsx` | Textarea + send button |
| `src/components/chat/TypingIndicator.jsx` | Animated typing dots |
| `src/components/chat/SuggestedQuestions.jsx` | Quick-start question chips |
| `src/components/chat/EscalationBanner.jsx` | Post-escalation banner with ticket ID |
| `src/components/chat/SourceBadge.jsx` | Grounding source citation badge |
| `src/components/dashboard/TicketList.jsx` | Ticket table with status badges |
| `src/components/dashboard/StatsPanel.jsx` | Dashboard KPI cards |
| `src/components/layout/Navbar.jsx` | Navigation bar |
| `src/components/common/LoadingSpinner.jsx` | Spinning loader |
| `src/components/common/Badge.jsx` | Color-coded status badges |
| `src/utils/formatters.js` | Date and currency formatters |
| `src/utils/constants.js` | App-wide constants |
| `docs/PHASE_1_REPORT.md` | This report |

---

## Files Modified

| File | Change |
|---|---|
| `docs/IMPLEMENTATION_STATUS.md` | Updated to Phase 1 in progress |

---

## Dependencies

### Server Dependencies
```json
{
  "@google/generative-ai": "^0.21.0",
  "bcryptjs": "^2.4.3",
  "cookie-parser": "^1.4.6",
  "cors": "^2.8.5",
  "dotenv": "^16.4.5",
  "express": "^4.19.2",
  "express-rate-limit": "^7.4.1",
  "helmet": "^7.1.0",
  "joi": "^17.13.3",
  "jsonwebtoken": "^9.0.2",
  "mongoose": "^8.7.3",
  "socket.io": "^4.7.5"
}
```

### Client Dependencies
```json
{
  "axios": "^1.7.7",
  "lucide-react": "^0.456.0",
  "react": "^18.3.1",
  "react-dom": "^18.3.1",
  "react-router-dom": "^6.27.0",
  "socket.io-client": "^4.7.5",
  "zustand": "^5.0.1"
}
```

**Status:** Packages listed in package.json. npm install has NOT been run (Node.js not installed).

---

## Commands to Execute After Node.js Installation

```bash
# 1. Verify Node.js installation
node --version   # Must be >= 18.0.0
npm --version    # Must be >= 9.0.0

# 2. Install all dependencies
cd d:\shopAssist-Ai
npm install
npm install --workspace=server
npm install --workspace=client

# 3. Add your Gemini API key to server/.env
# Edit d:\shopAssist-Ai\server\.env
# Replace: GEMINI_API_KEY=REPLACE_WITH_YOUR_GEMINI_API_KEY
# With: GEMINI_API_KEY=your_actual_key

# 4. Add a JWT secret to server/.env
# Generate: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
# Replace JWT_SECRET value with the generated string

# 5. Start development servers
npm run dev

# 6. Test health endpoint
curl http://localhost:5000/api/health
```

---

## Verification

### Tests That Cannot Run (Blocked by Node.js)
| Test | Expected Result | Status |
|---|---|---|
| `npm install` succeeds | All packages installed | ⏳ BLOCKED — Node.js not installed |
| Server starts | Logs "MongoDB Atlas connected" | ⏳ BLOCKED |
| Health endpoint responds | `{ status: 'ok' }` | ⏳ BLOCKED |
| Client builds | Vite compiles successfully | ⏳ BLOCKED |
| MongoDB connection | Atlas cluster responds | ⏳ BLOCKED |

### Tests That Can Be Verified Now (Static)
| Test | Expected Result | Status |
|---|---|---|
| `server.js` loads all routes | No missing module errors | ✅ All route files exist |
| All models are defined | Schemas have required fields | ✅ Verified by inspection |
| `.env` has MongoDB URI | Valid Atlas connection string | ✅ Configured |
| Middleware chain is correct | errorHandler is last | ✅ Verified in server.js |
| `.gitignore` excludes `.env` | `.env` pattern present | ✅ Verified |

---

## Errors Encountered

### Critical: Node.js Not Installed
- **Issue:** Node.js binary (`node.exe`) is not present anywhere on the system PATH or common installation directories
- **Impact:** Cannot run `npm install` or start the server/client
- **Resolution:** User must install Node.js v20 LTS. See `SETUP_NODEJS.bat` for instructions
- **Workaround:** All source code has been written. Once Node.js is installed, a single `npm install` will resolve all dependencies

### Non-Critical: Gemini API Key Missing
- **Issue:** `GEMINI_API_KEY` in `server/.env` is a placeholder
- **Impact:** AI features (Phase 4+) will not work until the key is added
- **Resolution:** User must add their Gemini API key. Phase 1 and Phase 2 features do not require Gemini
- **Workaround:** Server uses lazy initialization — it will start without the key; Gemini is only called when the chat endpoint is hit

### Non-Critical: JWT Secret Is Placeholder
- **Issue:** `JWT_SECRET` in `server/.env` is a placeholder string
- **Impact:** JWT tokens will be generated but are not cryptographically secure
- **Resolution:** Generate a strong 64-char hex secret and replace the placeholder before testing auth

---

## Remaining Issues

1. **Node.js installation required** — the highest priority blocker
2. **Gemini API key required** — needed before Phase 4
3. **JWT secret must be generated** — needed before Phase 2 auth testing
4. **MongoDB Atlas Vector Search index** — must be created before Phase 3 (via Atlas UI or script)
5. **Stub routes return 501** — expected; will be replaced in Phases 2–7

---

## Security Considerations

- `server/.env` is in `.gitignore` and will never be committed
- MongoDB credentials in `server/.env` were sourced from the Atlas credentials file provided in Downloads
- Password hashing uses bcryptjs with salt rounds = 12 (Phase 2 implementation)
- JWT uses HTTP-only cookies to prevent XSS token theft
- Error handler never exposes stack traces or internal errors to clients
- All rate limiters use IP-based tracking
- Order model has compound index enforcing `{ orderId, userId }` to prevent cross-user queries

---

## Next Phase

**Phase 2: Database Models and Authentication**

Phase 2 will implement:
- `POST /api/auth/register` — with bcrypt password hashing and JWT issuance
- `POST /api/auth/login` — email/password validation
- `GET /api/auth/me` — return authenticated user
- `POST /api/auth/logout` — clear JWT cookie
- Replace stub auth routes with real controllers
- Add demo user seed script
- Test full auth flow end-to-end

**Phase 2 prerequisite:** Node.js must be installed and `npm install` must succeed.
