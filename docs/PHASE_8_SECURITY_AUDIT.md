# Phase 8 Security Audit — ShopAssist AI

> **Audit Date:** 2026-11-29  
> **Scope:** Auth, RBAC, Customer Isolation, AI/Tool Execution, Orders, Tickets, Admin APIs, MongoDB Queries, Socket.IO, HTTP Headers, CORS, Error Handling, Secrets  

---

## Summary of Findings

| ID | Area | Finding | Severity | Status |
|---|---|---|---|---|
| SEC-01 | AI / Chat | Prompt injection detection middleware not yet implemented (planned in Phase 8) | High | ✅ Fixed (`promptGuard.js`) |
| SEC-02 | Input / MongoDB | No recursive NoSQL operator (`$...`) & prototype-key sanitization on `req.body`, `req.query`, `req.params` | Medium | ✅ Fixed (`sanitize.js`) |
| SEC-03 | Socket.IO | `join_conversation` and `human_message` lacked `ObjectId` validation, handshake `io.use()` auth, and ticket assignment check | Medium | ✅ Fixed (`socketService.js`) |
| SEC-04 | Rate Limiting | `POST /api/tickets` lacks a dedicated rate limiter against ticket-creation spam | Medium | ✅ Fixed (`rateLimiter.tickets`) |
| SEC-05 | HTTP / Timeouts | Helmet CSP disabled unconditionally (`contentSecurityPolicy: false`); `httpServer` lacks explicit `requestTimeout` / `headersTimeout` | Low | ✅ Fixed (`server.js`) |
| SEC-06 | Admin Queries | `listAllConversations` (`status`) and `listAllTickets` (`status`, `priority`) accept unvalidated query strings | Low | ✅ Fixed (`adminController.js`, `ticketService.js`) |
| SEC-07 | Error Handling | Malformed JSON `SyntaxError` from `express.json` should return a clean `400` without parser details | Low | ✅ Fixed (`errorHandler.js`) |
| SEC-08 | Auth & Cookies | `authController` uses bcrypt (12 rounds), HTTP-only cookies, `sameSite` (`lax` dev / `strict` prod), `secure` in prod, forced `role: 'customer'` | Verified OK | ✅ Secure |
| SEC-09 | Customer Isolation | `orderService`, `ticketService`, `chatController`, and `getOrderStatus` strictly scope all customer queries to `req.user._id` | Verified OK | ✅ Secure |
| SEC-10 | AI Tool Execution | `toolExecutor.js` injects `{ userId, conversationId }` server-side and rejects unknown tools | Verified OK | ✅ Secure |
| SEC-11 | Secrets | `.gitignore` excludes `.env` and `server/.env`; `db.js` redacts MongoDB credentials from logs | Verified OK | ✅ Secure |

---

## Remediation Plan (Phase 8 Implementation)

1. Create `server/middleware/promptGuard.js` to detect and block common prompt-injection patterns (`400`) and increment `User.suspiciousActivityCount` / `flaggedForReview` (at `>= 3` attempts).
2. Create `server/middleware/sanitize.js` to recursively strip `$`-prefixed keys and `__proto__`/`constructor`/`prototype` from `req.body`, `req.query`, and `req.params`.
3. Add `tickets` rate limiter (`15 requests / 15 min`) in `server/middleware/rateLimiter.js` and mount on `POST /api/tickets`.
4. Harden `server/services/socketService.js` with `io.use()` authentication middleware, `ObjectId.isValid` checks, and conversation existence verification.
5. Enable production Helmet CSP, mount `sanitizeInput` globally in `server/server.js`, and set `httpServer.requestTimeout = 30000` and `headersTimeout = 35000`.
6. Validate `status`/`priority` query filters in `adminController.js` and `ticketService.js`, and handle `entity.parse.failed` (`SyntaxError`) cleanly in `errorHandler.js`.
