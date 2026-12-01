# Repository Audit — ShopAssist AI

> **Audit Date:** 2026-11-29  
> **Auditor:** Planning Phase AI Agent  
> **Repository Path:** `d:\shopAssist-Ai`  
> **Challenge:** India AI Open — AI Engineer Build Challenge  

---

## 1. What Was Inspected

The following aspects of the repository were examined during this audit:

| Area | Inspection Method |
|---|---|
| Root directory and all subdirectories | Recursive file enumeration |
| Hidden and system files | Force-recursive directory scan |
| Node.js project files (`package.json`, `.env`) | File search |
| Frontend source (`src/`, `public/`) | Directory scan |
| Backend source (`server/`, `api/`, `routes/`) | Directory scan |
| Database models and schemas | File search |
| AI and RAG integration | File content search |
| Environment configuration | `.env*` file scan |
| README and documentation | File content read |
| Test files and configuration | File search |
| Deployment configuration | File search |

---

## 2. Audit Result

> [!CAUTION]
> The repository directory `d:\shopAssist-Ai` is **completely empty**. Zero files and zero subdirectories were found. This is confirmed by multiple independent scans including hidden-file and force-recursive enumeration.

```
D:\shopAssist-Ai\
  (empty — 0 items)
```

**Disk usage:** 1.16 GB used on D:\ drive (from other files), with the ShopAssist-Ai folder containing no content.

---

## 3. What Currently Exists

**Nothing.** This is a greenfield project. No code, configuration, documentation, database models, routes, or dependencies exist.

| Category | Status |
|---|---|
| `package.json` (root) | ❌ Not present |
| `package.json` (client) | ❌ Not present |
| `package.json` (server) | ❌ Not present |
| React frontend | ❌ Not present |
| Express backend | ❌ Not present |
| MongoDB models | ❌ Not present |
| AI/Gemini integration | ❌ Not present |
| RAG implementation | ❌ Not present |
| Vector database config | ❌ Not present |
| Authentication | ❌ Not present |
| Environment variables | ❌ Not present |
| README | ❌ Not present |
| Tests | ❌ Not present |
| Deployment config | ❌ Not present |
| Docker/CI files | ❌ Not present |

---

## 4. What Is Reusable

Since there are no existing files, nothing can be reused. The entire application must be built from scratch.

---

## 5. What Is Missing

Everything required for the ShopAssist AI application is absent:

- **Frontend:** React application, components, routing, state management, chat UI, Tailwind CSS config
- **Backend:** Express server, middleware, route handlers, controllers, services
- **Database:** MongoDB models (User, Conversation, Message, Order, Product, SupportTicket, KnowledgeDocument)
- **AI Layer:** Gemini API client, tool definitions, function-calling orchestration
- **RAG Pipeline:** Document ingestion, text chunking, embedding generation, vector search, context injection
- **Human Handoff:** Escalation logic, ticket creation, support dashboard
- **Security:** JWT authentication, rate limiting, input validation, authorization guards
- **Configuration:** `.env` template, project scaffolding

---

## 6. What Is Broken

Nothing is broken — there is no code to break. This is a fresh start.

---

## 7. What Requires Further Verification

| Item | Requires Verification |
|---|---|
| MongoDB Atlas cluster availability | Confirm Atlas project and connection string |
| Google Gemini API key | Confirm key is active and has function-calling access |
| Node.js and npm version on deployment target | Verify runtime version ≥ 18 |
| MongoDB Atlas Vector Search tier | Confirm Atlas tier supports vector search (M10+) |
| Email service for Nodemailer | Confirm whether SMTP/Gmail credentials are available |
| Domain and hosting | Confirm deployment target (Render, Railway, Vercel, etc.) |

---

## 8. Important Technical Decisions

### Decision 1: Monorepo vs. Separate Repos
**Decision:** Use a monorepo with `/client` and `/server` directories.  
**Reason:** Simplifies development, single git history, easier deployment configuration for a student-led project.

### Decision 2: Vector Search Provider
**Decision:** Use MongoDB Atlas Vector Search.  
**Reason:** No external vector DB dependency. Keeps the architecture within MongoDB. Atlas Search supports approximate nearest neighbor (ANN) with cosine similarity. Requires Atlas cluster tier M10 or higher, or Atlas Search on Flex tier.

### Decision 3: AI Model
**Decision:** Google Gemini 1.5 Pro with function calling.  
**Reason:** Supports native tool/function calling, large context window (1M tokens), capable of RAG-style grounded generation.

### Decision 4: Real-time Chat
**Decision:** Socket.IO for human agent takeover, REST polling for standard AI responses.  
**Reason:** Socket.IO is justified specifically for the human-handoff phase where a live agent joins the conversation. Standard REST is sufficient for AI responses which are fast and stateless.

### Decision 5: Authentication
**Decision:** JWT-based authentication with HTTP-only cookies.  
**Reason:** No existing auth system to inherit. HTTP-only cookies prevent XSS token theft. Standard for MERN applications.

### Decision 6: Embedding Model
**Decision:** Google Generative AI Embedding API (`text-embedding-004` or `embedding-001`).  
**Reason:** Keeps AI dependencies within the Google ecosystem. Free tier available. Outputs 768-dimensional vectors compatible with Atlas Vector Search.

---

## 9. Potential Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| MongoDB Atlas Vector Search requires paid tier | Medium | High | Use M0 free tier with Atlas Search or use in-memory cosine similarity for demo |
| Gemini API rate limits | Medium | Medium | Implement retry with exponential backoff, cache frequent responses |
| Prompt injection via customer messages | High | High | Backend validation, system prompt hardening, tool authorization checks |
| AI hallucinating order/product data | Medium | Critical | Only return data fetched by backend tools, never infer |
| Socket.IO complexity for demo scope | Low | Low | Fallback to polling if Socket.IO proves too complex |
| JWT secret exposure | Low | Critical | Use `.env` with strong random secret, never commit to git |
| Embedding generation cost/latency | Low | Medium | Batch embed during ingestion, cache embeddings in MongoDB |
| Cross-user data leakage | Low | Critical | All DB queries must include `userId` filter |

---

## 10. Conclusion

The ShopAssist AI project is a **greenfield implementation**. No existing code needs to be preserved, migrated, or refactored. The implementation plan can proceed with clean, opinionated architecture choices without compatibility constraints. This is an advantage: the codebase can be built with best practices from the start.

The planning phase is complete. Implementation should not start until the plan is reviewed and approved.
