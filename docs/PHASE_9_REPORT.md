# Phase 9 Report — Testing and Evaluation

> **Phase:** 9 of 10  
> **Status:** ✅ Complete & Verified  
> **Date:** 2026-11-29  
> **Challenge:** India AI Open — AI Engineer Build Challenge  

---

## Phase Summary

Phase 9 objective was to evaluate ShopAssist across product/policy/order accuracy, tool selection, customer data isolation, prompt-injection resistance, the "knows when to stop" escalation behavior, and local performance/reliability.

---

## Implementation Details

1. **Evaluation Plan (`docs/PHASE_9_EVALUATION_PLAN.md`)**: Defined 14 measurable evaluation criteria and separated deterministic unit evaluation from live end-to-end evaluation.
2. **18-Scenario Dataset (`server/tests/evalDataset.json`)**: Created 18 representative scenarios covering product search/comparison, store policies, own/invalid/nonexistent/cross-customer orders, damaged items, missing orders, duplicate charges, refunds, human requests, repeated failures, unsupported questions, prompt injection, casual greetings, and multi-turn context.
3. **Deterministic Evaluation Suite (`server/tests/phase9.test.js`)**: Automated all 18 scenarios using `node:test`, computing escalation precision/recall, false escalation rate, tool selection accuracy, and unauthorized access rate.
4. **Live E2E & Performance Benchmark (`server/scripts/runLiveEval.js`)**: Automated 12-step live journey against `http://localhost:5000`, MongoDB Atlas, `gemini-3-flash-preview`, and Socket.IO, measuring real API and chat latencies.
5. **Bug Fixed During Evaluation (`server/services/escalationEngine.js`)**:
   - `EVAL-10` caught a brittle exact-phrase regex for `missing_order` (`"package lost"` vs `"package is lost"`). Updated `missing_order` pattern to match natural variations (`never arrived`, `never received`, `not received`, `package.*lost`, `lost in transit`, `marked delivered.*(not|never)`).
6. **Evaluation Results (`docs/PHASE_9_EVALUATION_RESULTS.md`)**: Documented full confusion-matrix metrics, 18-row escalation table, and live latency measurements.

---

## Verification

| Check | Result | Details |
|---|---|---|
| `npm test --workspace=server` | ✅ Passed | **56/56** unit tests passed across 16 suites (Phases 2–9), 0 failed |
| `npm run build` (`vite build`) | ✅ Passed | Client production build succeeded in 7.45s (1,699 modules) |
| Live E2E Benchmark (`node scripts/runLiveEval.js`) | ✅ Passed | **12/12** live checks passed; API avg `359 ms`, Gemini chat avg `3,850 ms`, Socket.IO `802 ms` |
| Browser-based UI E2E | ⏳ Blocked | Chrome remote debugging (`DevToolsActivePort`) not enabled on local machine |

### Manual Browser Verification Instructions
1. Run `npm run dev` in `d:\shopAssist-Ai`.
2. Open `http://localhost:5173`.
3. Test Customer Journey (`customer1@demo.com` / `Demo1234!`): ask product/policy/order questions, trigger escalation (`"My headphones arrived damaged"`), check `/orders` and `/tickets`.
4. Test Support & Admin (`agent@demo.com` and `admin@demo.com` / `Demo1234!`): open `/dashboard` → `/tickets/:id` to send a live reply and resolve the ticket, and check `/admin`.

---

## Known Limitations & Recommended Improvements

1. **Automated Browser E2E:** Local Chrome remote debugging was unavailable, so UI visual/browser E2E remains a manual verification item.
2. **Gemini Chat Latency:** Live Gemini tool-calling turns averaged `3,850 ms` (`2.79s–4.46s`); streaming responses or caching frequent policy answers could reduce perceived latency in future iterations.
3. **Atlas Vector Search Fallback:** Product/knowledge search works reliably with keyword fallback and in-memory cosine similarity; verify Atlas M10+/Search index status in Atlas UI before competition judging.

---

## Next Phase

**Phase 10: Deployment and Demo Preparation** — awaiting your review and approval before starting.
