# Phase 4 Report — Gemini AI Agent with Controlled Tools

> **Phase:** 4 of 10  
> **Status:** ✅ Complete & Verified at Runtime  
> **Date:** 2026-11-29  
> **Challenge:** India AI Open — AI Engineer Build Challenge  

---

## Phase Summary

Phase 4 objective was to configure and verify the Google Gemini API integration, implement the 4 controlled backend tools, build the single-agent orchestrator with deterministic escalation pre-checks and function-calling loops, expose the chat and conversation persistence APIs, and verify everything end-to-end against live Gemini and MongoDB Atlas.

---

## Implementation Details

1. **Gemini Configuration & Model Verification (`server/config/gemini.js`)**:
   - Verified `GEMINI_API_KEY` is configured in `server/.env` (never logged or exposed).
   - Updated chat model to `gemini-3-flash-preview` (configurable via `GEMINI_MODEL`) and embedding model to `gemini-embedding-001` (3072 dimensions, configurable via `GEMINI_EMBEDDING_MODEL`), after live API checks showed `gemini-1.5-pro` / `gemini-2.5-flash` / `text-embedding-004` were unavailable on v1beta for this key.
   - Updated `server/scripts/createIndexes.js` `numDimensions` to `3072` to match `gemini-embedding-001`.
2. **Phase 3 Embeddings & Atlas Indexes Completed**:
   - Re-ran `seedProducts.js` (20 products embedded) and `seedKnowledge.js` (5 knowledge docs embedded).
   - Ran `createIndexes.js` and created/requested `products_vector_index` and `knowledge_vector_index` on MongoDB Atlas.
   - Added `queryTxt` fallback alongside `querySrv` in `server/config/db.js`.
3. **Controlled Backend Tools (`server/tools/`)**:
   - `toolDefinitions.js`: Gemini `functionDeclarations` for `searchProducts`, `searchStoreKnowledge`, `getOrderStatus`, `createSupportTicket`. Neither `userId` nor `conversationId` is exposed as a model parameter.
   - `searchProducts.js`: Queries `vectorSearch.searchProducts` and returns verified catalog facts.
   - `searchStoreKnowledge.js`: Queries `vectorSearch.searchKnowledge` and returns grounded chunks + source citations.
   - `getOrderStatus.js`: Validates order ID format and queries `Order.findOne({ orderId, userId })` strictly scoped to the authenticated user.
   - `createSupportTicket.js`: Generates `TKT-YYYYMMDD-XXXX`, creates `SupportTicket` in MongoDB, locks `Conversation` (`status: 'escalated'`), and returns confirmed ticket details idempotently.
   - `toolExecutor.js`: Routes tool calls server-side, rejects unknown tools, and injects authenticated `{ userId, conversationId }`.
4. **Agent Orchestrator (`server/services/agentOrchestrator.js`)**:
   - Refuses autonomous AI responses if `conversation.status === 'escalated'`.
   - Runs deterministic pre-Gemini escalation checks for explicit human requests, payment failures/duplicate charges, damaged/missing products, refund disputes, and `failedAttempts >= 3`.
   - Executes Gemini chat with up to `MAX_TOOL_TURNS = 5` function-calling rounds, collecting `toolsUsed`, `sources`, and confirmed `ticket`.
   - Handles Gemini API failures gracefully without crashing.
5. **Chat Controller & Routes (`server/controllers/chatController.js`, `server/routes/chat.js`)**:
   - `POST /api/chat` (`requireAuth`, `rateLimiter.chat`, `validate(schemas.chatMessage)`).
   - `GET /api/chat/conversations`, `GET /api/chat/conversations/:id`, `POST /api/chat/conversations/:id/close` (all strictly scoped to `req.user._id`).
6. **Tests (`server/tests/phase4.test.js`)**: Added 12 unit tests covering tool definitions, tool executor, `getOrderStatus` authorization, `createSupportTicket`, deterministic escalation, locked-conversation refusal, function-calling loop, and Gemini error handling.

---

## Files Created

| File | Purpose |
|---|---|
| `server/tools/toolDefinitions.js` | Gemini function declarations for 4 controlled tools |
| `server/tools/searchProducts.js` | Product catalog search tool |
| `server/tools/searchStoreKnowledge.js` | Store policy/FAQ search tool with source citations |
| `server/tools/getOrderStatus.js` | User-scoped order lookup tool |
| `server/tools/createSupportTicket.js` | Backend-confirmed ticket creation & conversation lock tool |
| `server/tools/toolExecutor.js` | Server-side tool router & auth context injector |
| `server/services/agentOrchestrator.js` | Single-agent orchestrator with deterministic escalation + tool loop |
| `server/controllers/chatController.js` | Chat & conversation persistence endpoints |
| `server/tests/phase4.test.js` | 12 Phase 4 unit tests |
| `docs/PHASE_4_REPORT.md` | This Phase 4 report |

---

## Files Modified

| File | Reason |
|---|---|
| `server/config/gemini.js` | Updated default models to `gemini-3-flash-preview` and `gemini-embedding-001` |
| `server/config/db.js` | Added `queryTxt` alongside `querySrv` for public DNS fallback |
| `server/scripts/createIndexes.js` | Updated vector `numDimensions` from `768` to `3072` |
| `server/routes/chat.js` | Replaced 501 stubs with `chatController` + `requireAuth`, `rateLimiter.chat`, and Joi validation |
| `docs/IMPLEMENTATION_STATUS.md` | Updated phase tracking and verified features |

---

## Verification

| Check | Result | Details |
|---|---|---|
| `GEMINI_API_KEY` check | ✅ Passed | Key present (`LENGTH=53`, never printed) |
| Gemini embedding (`gemini-embedding-001`) | ✅ Passed | `DIMS=3072` |
| Gemini chat (`gemini-3-flash-preview`) | ✅ Passed | Returned `OK` |
| `node scripts/seedProducts.js` | ✅ Passed | 20 products seeded with embeddings |
| `node scripts/seedKnowledge.js` | ✅ Passed | 5 knowledge docs seeded with embeddings |
| `node scripts/createIndexes.js` | ✅ Passed | Created/requested `products_vector_index` and `knowledge_vector_index` |
| `npm test --workspace=server` | ✅ Passed | **32/32** tests passed across 8 suites (Phases 2, 3, 4) |
| `npm run build` | ✅ Passed | Client production build succeeded in 5.99s |
| Live `POST /api/chat` (product question) | ✅ Passed | Gemini called `searchProducts`, `ESC=False`, grounded SoundCore Pulse answer |
| Live `POST /api/chat` (policy question) | ✅ Passed | Gemini called `searchStoreKnowledge`, `ESC=False`, grounded 14-day return answer |
| Live `POST /api/chat` (refund + damaged) | ✅ Passed | Deterministic escalation created `TKT-20261129-CA62` (`priority=high`) |
| Live `POST /api/chat` (follow-up on locked conv) | ✅ Passed | Refused autonomous reply (`detectedIntent=already_escalated`) |
| Live `GET /api/chat/conversations/:id` | ✅ Passed | `status=escalated`, `MSG_COUNT=8` persisted |

---

## Remaining Issues / Notes

- No `.git` repo is initialized yet; `.gitignore` excludes `.env` and `server/.env`.
- Order seed data (`server/scripts/seedOrders.js`) and order REST routes (`server/routes/orders.js`) are scheduled for **Phase 5: Order Tracking with Authorization**.

---

## Next Phase

**Phase 5: Order Tracking with Authorization** — awaiting your review and approval before starting.
