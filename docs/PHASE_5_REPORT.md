# Phase 5 Report — Order Tracking with Authorization

> **Phase:** 5 of 10  
> **Status:** ✅ Complete & Verified at Runtime  
> **Date:** 2026-11-29  
> **Challenge:** India AI Open — AI Engineer Build Challenge  

---

## Phase Summary

Phase 5 objective was to implement read-only, strictly user-scoped order tracking APIs and services, seed realistic demo orders across two customer accounts, wire the AI agent's `getOrderStatus` tool to the shared order service, and verify zero cross-customer data leakage.

---

## Implementation Details

1. **Reused Existing Order Model (`server/models/Order.js`)**: Preserved the existing schema with all 8 order statuses (`pending`, `confirmed`, `processing`, `shipped`, `out_for_delivery`, `delivered`, `cancelled`, `returned`), payment statuses, tracking fields, and `{ orderId, userId }` compound index.
2. **Order Service (`server/services/orderService.js`)**:
   - `validateOrderId`: Validates `/^[A-Z0-9-]{4,30}$/` before touching MongoDB.
   - `listUserOrders`: Strictly scoped to `{ userId }`, supports optional validated `status` filter and pagination.
   - `getUserOrderByOrderId`: Strictly queries `Order.findOne({ orderId: check.normalized, userId })` and never reveals whether an order ID exists on another user's account.
   - `formatOrderResponse`: Returns sanitized order & tracking fields (`orderId`, `status`, `paymentStatus`, `trackingNumber`, `courier`, `estimatedDelivery`, `deliveredAt`, `total`, `shippingAddress`, `items`).
3. **Order Controller & Routes (`server/controllers/orderController.js`, `server/routes/orders.js`)**:
   - `GET /api/orders` (`listOrders`) and `GET /api/orders/:orderId` (`getOrder`), read-only, protected by `requireAuth` and `requireRole('customer', 'support', 'admin')`.
4. **AI Agent Tool Integration (`server/tools/getOrderStatus.js`)**:
   - Refactored `getOrderStatus` to delegate to `orderService.getUserOrderByOrderId(orderId, userId)`, ensuring REST API and Gemini tool share identical validation and user-isolation rules.
   - `toolExecutor.js` continues to inject `userId` strictly from the authenticated request so Gemini cannot choose or override `userId`.
5. **Demo Orders Data & Seed Script (`server/data/orders.json`, `server/scripts/seedOrders.js`)**:
   - Created 10 realistic demo orders (6 for `customer1@demo.com`, 4 for `customer2@demo.com`) covering all 8 order statuses, Indian couriers (`Delhivery`, `BlueDart`, `Xpressbees`), and tracking numbers.
   - `seedOrders.js` upserts idempotently by `orderId`.
6. **Tests (`server/tests/phase5.test.js`)**: Added 6 unit tests covering own-order lookup, cross-customer denial without existence leakage, invalid order ID `400`, unauthenticated `401`, order listing + status filter validation, and `getOrderStatus` userId isolation.

---

## Files Created

| File | Purpose |
|---|---|
| `server/services/orderService.js` | Shared, strictly user-scoped order validation, listing, and lookup service |
| `server/controllers/orderController.js` | Read-only order REST endpoints (`listOrders`, `getOrder`) |
| `server/data/orders.json` | 10 realistic demo orders across `customer1@demo.com` and `customer2@demo.com` |
| `server/scripts/seedOrders.js` | Idempotent demo order seed script |
| `server/tests/phase5.test.js` | 6 Phase 5 unit tests |
| `docs/PHASE_5_REPORT.md` | This Phase 5 report |

---

## Files Modified

| File | Reason |
|---|---|
| `server/routes/orders.js` | Replaced 501 stubs with `orderController`, `requireAuth`, and `requireRole` |
| `server/tools/getOrderStatus.js` | Refactored to delegate to `orderService.getUserOrderByOrderId` |
| `docs/IMPLEMENTATION_STATUS.md` | Updated phase tracking and verified features |

---

## Dependencies

No new npm packages were added in Phase 5.

---

## Commands Executed & Verification

| Command / Check | Result | Details |
|---|---|---|
| `npm test --workspace=server` | ✅ Passed | **38/38** tests passed across 9 suites (Phases 2–5), 0 failed |
| `npm run build` | ✅ Passed | Client production build (`vite build`) succeeded in 5.20s |
| `node scripts/seedOrders.js` | ✅ Passed | Seeded/updated 10 demo orders in MongoDB Atlas `shopassist` |
| Live `GET /api/orders` (unauthenticated) | ✅ Passed | Rejected with `401` |
| Live `GET /api/orders` (as `customer1@demo.com`) | ✅ Passed | Returned `count: 6, total: 6` (only `customer1`'s orders) |
| Live `GET /api/orders/ORD-2024-001` (own order) | ✅ Passed | `200`, `status: shipped`, `courier: Delhivery`, `trackingNumber: DLV-88492011` |
| Live `GET /api/orders/ORD-2024-007` (belongs to `customer2`) | ✅ Passed | Denied with `404` (no data or existence leaked) |
| Live `GET /api/orders/bad!id` | ✅ Passed | Rejected with `400` |
| Live Gemini `POST /api/chat` (`Where is my order ORD-2024-001?`) | ✅ Passed | Called `getOrderStatus`, `ESC=False`, grounded Delhivery tracking response |
| Live Gemini `POST /api/chat` (`Where is order ORD-2024-007?`) | ✅ Passed | Called `getOrderStatus` + `createSupportTicket`, `ESC=True`, created `TKT-20261129-9E6E`, zero cross-user leakage |

---

## Remaining Issues / Blockers

None for Phase 5. All planned Phase 5 features are implemented and verified.

---

## Security Considerations

- **Zero cross-customer leakage:** Every DB query in `orderService.js` includes `userId` from the authenticated JWT session.
- **No existence leakage:** Accessing another customer's `orderId` returns `404` with the same generic message as a non-existent order.
- **Model cannot spoof `userId`:** `toolExecutor.js` injects `userId` server-side; `getOrderStatus` ignores any extra arguments.
- **Read-only:** No mutation endpoints exist on `/api/orders`.

---

## Next Phase

**Phase 6: Escalation Engine and Support Ticket System** — awaiting your review and approval before starting.
