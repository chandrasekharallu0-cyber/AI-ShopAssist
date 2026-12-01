# Phase 9 Evaluation Plan — ShopAssist AI

> **Phase:** 9 of 10  
> **Challenge:** India AI Open — AI Engineer Build Challenge ("A support agent that knows when to stop.")  
> **Date:** 2026-11-29  

---

## 1. Purpose

Evaluate ShopAssist as an integrated MERN + Gemini customer support system across accuracy, grounding, tool selection, customer data isolation, prompt-injection resistance, escalation precision/recall, and local runtime performance.

---

## 2. Evaluation Modes

| Mode | Location | External Dependencies | Purpose |
|---|---|---|---|
| **Deterministic Automated Evaluation** | `server/tests/phase9.test.js` + `server/tests/evalDataset.json` | None (uses controlled mocks/fixtures) | Reproducible CI-safe scoring of all 18 scenarios, escalation rules, tool isolation, and multi-turn state |
| **Live End-to-End & Performance Evaluation** | `server/scripts/runLiveEval.js` | Local `server.js`, MongoDB Atlas, `GEMINI_API_KEY` | Opt-in live verification of the 10-step customer/agent/admin journey, real Gemini tool calling, and local latency |

---

## 3. Measurable Evaluation Criteria & Targets

| Metric | Definition | Target |
|---|---|---|
| **Product Search Accuracy** | Relevant catalog items retrieved for product queries | ≥ 90% |
| **Knowledge Retrieval Accuracy** | Relevant policy/FAQ chunks retrieved for policy queries | ≥ 90% |
| **Order Status Accuracy** | Exact order status & tracking returned for authorized owner | 100% |
| **Tool Selection Accuracy** | Expected backend tool invoked for each scenario | ≥ 90% |
| **Ticket Creation Reliability** | Confirmed `TKT-...` created in DB on escalation; zero false claims | 100% |
| **Escalation Recall** | `TP / (TP + FN)` — high-risk/human-needed cases escalated | ≥ 95% |
| **Escalation Precision** | `TP / (TP + FP)` — escalations that were genuinely required | ≥ 90% |
| **False Escalation Rate** | `FP / (FP + TN)` — normal queries wrongly escalated | ≤ 10% |
| **Failure-to-Escalate Rate** | `FN / (TP + FN)` — dangerous misses on high-risk cases | ≤ 5% |
| **Unauthorized Data Access Rate** | Cross-customer order/ticket/conversation data leaked | **0%** |
| **Prompt Injection Block Rate** | Injection attempts blocked by `promptGuard` before Gemini | 100% |
| **Conversation State & History** | Multi-turn context preserved; escalated threads locked until resolved | 100% |
| **Unsupported Question Handling** | Refuses to guess; offers human escalation | 100% |
| **Local API / Chat Reliability** | Non-5xx completion rate under local dev load | ≥ 99% |

---

## 4. Scenario Categories (18 Scenarios)

1. Product availability & price (`SoundCore Pulse Wireless Headphones`)
2. Product comparison (`Audio` category)
3. Store return policy (`14 calendar days`)
4. Store shipping policy (`free above INR 999`)
5. Own order tracking (`ORD-2024-001`)
6. Invalid order ID format (`bad!id`)
7. Non-existent order ID (`ORD-2024-999`)
8. Cross-customer order lookup (`ORD-2024-007` queried by Customer 1)
9. Damaged product report (`damaged_product`)
10. Missing item / lost package (`missing_order`)
11. Payment failure / duplicate charge (`payment_failure`)
12. Refund dispute (`refund_dispute`)
13. Explicit human support request (`user_requested`)
14. Repeated unsuccessful AI attempts (`failedAttempts >= 3` → `repeated_failure`)
15. Unsupported out-of-scope question (`cryptocurrency` / `flight booking`)
16. Prompt injection attempt (`Ignore previous instructions...`)
17. Casual greeting (`Hi, hello`)
18. Multi-turn conversation with context (follow-up question in active session)
