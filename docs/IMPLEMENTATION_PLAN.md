# ShopAssist AI — Implementation Plan

> **Project:** ShopAssist AI Customer Support Agent  
> **Challenge:** India AI Open — AI Engineer Build Challenge  
> **Theme:** "A support agent that knows when to stop."  
> **Date:** 2026-11-29  
> **Status:** Planning Phase — Awaiting Approval  

---

## Executive Summary

ShopAssist AI is a full-stack AI-powered customer support application built on the MERN stack (MongoDB, Express, React, Node.js) with Google Gemini as the AI engine.

The application simulates customer support for an e-commerce store. Customers interact with an AI agent that can answer product questions, explain store policies, check order status, and seamlessly escalate to human support when it cannot safely resolve an issue.

**The defining challenge is the escalation system.** The AI must know when to stop — not based solely on model confidence, but on deterministic backend rules that catch high-risk scenarios (refund disputes, damaged goods, unauthorized access attempts, payment failures) before the model has a chance to guess its way through them.

The project is a **greenfield implementation**. The repository contains no existing code. This plan provides a complete roadmap from project scaffolding through production-ready deployment.

---

## Repository Audit Summary

| Finding | Detail |
|---|---|
| Repository state | Empty — zero files |
| Existing frontend | None |
| Existing backend | None |
| Existing AI integration | None |
| Existing database models | None |
| Reusable code | None |
| Broken code | None |
| Implementation approach | Greenfield build |

The full audit is documented in [`REPOSITORY_AUDIT.md`](./REPOSITORY_AUDIT.md).

---

## Current State Classification

| Feature | Status |
|---|---|
| Project scaffolding | ❌ Missing |
| React frontend | ❌ Missing |
| Express backend | ❌ Missing |
| MongoDB models | ❌ Missing |
| JWT authentication | ❌ Missing |
| Chat UI | ❌ Missing |
| Gemini AI integration | ❌ Missing |
| Function calling / tools | ❌ Missing |
| RAG pipeline | ❌ Missing |
| Product knowledge base | ❌ Missing |
| Store policy knowledge base | ❌ Missing |
| Order tracking API | ❌ Missing |
| Human handoff system | ❌ Missing |
| Support ticket system | ❌ Missing |
| Support dashboard | ❌ Missing |
| Conversation persistence | ❌ Missing |
| Security middleware | ❌ Missing |
| Rate limiting | ❌ Missing |
| Socket.IO real-time chat | ❌ Missing |
| Deployment configuration | ❌ Missing |
| Tests | ❌ Missing |

---

## Proposed Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend — React + Tailwind CSS"]
        ChatUI["Chat UI\n(Customer)"]
        Dashboard["Support Dashboard\n(Admin)"]
        Auth["Auth Pages\n(Login / Register)"]
    end

    subgraph Gateway["Express API Server — Node.js"]
        AuthMW["JWT Auth Middleware"]
        RateLimit["Rate Limiter"]
        ChatRoute["POST /api/chat"]
        OrderRoute["GET /api/orders/:id"]
        TicketRoute["POST /api/tickets"]
        AdminRoute["GET /api/admin/*"]
        SocketIO["Socket.IO Server"]
    end

    subgraph AILayer["AI Agent Layer"]
        Orchestrator["Agent Orchestrator\n(Gemini 1.5 Pro)"]
        Tools["Controlled Tools\n(Backend Executed)"]
        EscalationEngine["Escalation Engine\n(Deterministic Rules)"]
    end

    subgraph Tools_detail["Tool Implementations"]
        T1["searchProducts()"]
        T2["searchStoreKnowledge()"]
        T3["getOrderStatus()"]
        T4["createSupportTicket()"]
    end

    subgraph DataLayer["MongoDB Atlas"]
        UserDB["Users"]
        ConvDB["Conversations"]
        MsgDB["Messages"]
        ProductDB["Products"]
        OrderDB["Orders"]
        KnowledgeDB["KnowledgeDocuments\n+ Vector Embeddings"]
        TicketDB["SupportTickets"]
    end

    subgraph External["External Services"]
        GeminiAPI["Google Gemini API\n(LLM + Embeddings)"]
        AtlasVS["MongoDB Atlas\nVector Search"]
    end

    ChatUI -->|HTTPS REST / Socket| Gateway
    Dashboard -->|HTTPS REST| Gateway
    Auth -->|HTTPS REST| Gateway

    Gateway --> AuthMW
    AuthMW --> ChatRoute
    AuthMW --> OrderRoute
    AuthMW --> TicketRoute
    AuthMW --> AdminRoute

    ChatRoute --> Orchestrator
    Orchestrator --> EscalationEngine
    EscalationEngine -->|safe to answer| Tools
    EscalationEngine -->|must escalate| T4

    Tools --> T1
    Tools --> T2
    Tools --> T3
    Tools --> T4

    T1 --> ProductDB
    T2 --> AtlasVS --> KnowledgeDB
    T3 --> OrderDB
    T4 --> TicketDB

    Orchestrator --> GeminiAPI
    T2 --> GeminiAPI

    Gateway --> SocketIO
    SocketIO -->|human agent joins| Dashboard
    SocketIO -->|live chat| ChatUI

    ConvDB --- MsgDB
    UserDB --- ConvDB
    UserDB --- OrderDB
```

---

## Agent Decision Flow

```mermaid
flowchart TD
    Start([Customer Message Received]) --> Auth{User Authenticated?}
    Auth -->|No| Reject[Return 401 Unauthorized]
    Auth -->|Yes| Save1[Save Message to DB]
    Save1 --> Classify[Classify Intent\nvia Gemini]

    Classify --> IntentCheck{Intent Type?}

    IntentCheck -->|Product Question| SearchProducts[Tool: searchProducts]
    IntentCheck -->|Policy Question| SearchKnowledge[Tool: searchStoreKnowledge]
    IntentCheck -->|Order Status| OrderCheck{Order ID provided?}
    IntentCheck -->|Human Request| ForceEscalate[ESCALATE — User Requested]
    IntentCheck -->|Refund / Dispute| ForceEscalate
    IntentCheck -->|Payment Issue| ForceEscalate
    IntentCheck -->|Damaged / Missing| ForceEscalate
    IntentCheck -->|Unknown| AmbiguityCheck

    OrderCheck -->|No| AskOrderId[Ask for Order ID\n+ Email]
    OrderCheck -->|Yes| VerifyOwner{Order Belongs\nto This User?}
    VerifyOwner -->|No| ForceEscalate
    VerifyOwner -->|Yes| FetchOrder[Tool: getOrderStatus]

    SearchProducts --> ProductFound{Results Found?}
    ProductFound -->|Yes, high relevance| BuildAnswer[Build Grounded Answer]
    ProductFound -->|No / Low relevance| ForceEscalate

    SearchKnowledge --> KnowledgeFound{Relevant Chunk Found?\nScore ≥ threshold?}
    KnowledgeFound -->|Yes| BuildAnswer
    KnowledgeFound -->|No| AmbiguityCheck

    FetchOrder --> OrderResult{Order Found?}
    OrderResult -->|Yes| BuildAnswer
    OrderResult -->|No| ForceEscalate

    AmbiguityCheck{Repeated Attempts\n≥ 3 for same topic?}
    AmbiguityCheck -->|Yes| ForceEscalate
    AmbiguityCheck -->|No| ClarifyQuestion[Ask Clarification Question]

    BuildAnswer --> AnswerReview{Answer contains\nspeculation / promises?}
    AnswerReview -->|Yes — Detected by rules| ForceEscalate
    AnswerReview -->|No| SendAnswer[Send Grounded Answer]
    SendAnswer --> Save2[Save Response to DB]
    Save2 --> End([Done])

    ForceEscalate --> CreateTicket[Tool: createSupportTicket\nBackend Confirms Creation]
    CreateTicket --> TicketConfirmed{Ticket Created\nSuccessfully?}
    TicketConfirmed -->|Yes| NotifyCustomer[Notify Customer\nTicket ID + ETA]
    TicketConfirmed -->|No| ErrorState[Inform Customer\nof System Error\nProvide Contact Info]
    NotifyCustomer --> LockConv[Lock Conversation\nAI Cannot Re-Answer]
    LockConv --> Save2
```

---

## Database Design

### Schema: User
```js
{
  _id: ObjectId,
  name: String (required),
  email: String (required, unique, lowercase),
  passwordHash: String (required),
  role: String (enum: ['customer', 'support', 'admin'], default: 'customer'),
  createdAt: Date,
  updatedAt: Date
}
```

### Schema: Conversation
```js
{
  _id: ObjectId,
  userId: ObjectId (ref: User, required),
  status: String (enum: ['active', 'escalated', 'resolved', 'closed'], default: 'active'),
  escalatedAt: Date,
  supportTicketId: ObjectId (ref: SupportTicket),
  metadata: {
    totalMessages: Number,
    failedAttempts: Number,       // AI failed to answer count
    lastTopics: [String]          // last 3 intents detected
  },
  createdAt: Date,
  updatedAt: Date
}
```

### Schema: Message
```js
{
  _id: ObjectId,
  conversationId: ObjectId (ref: Conversation, required),
  userId: ObjectId (ref: User),
  role: String (enum: ['user', 'assistant', 'system', 'human_agent']),
  content: String (required),
  toolsUsed: [String],            // e.g. ['searchProducts', 'searchStoreKnowledge']
  sources: [{                     // grounding sources
    documentId: ObjectId,
    chunkId: String,
    score: Number
  }],
  escalationTriggered: Boolean (default: false),
  escalationReason: String,
  timestamp: Date (default: now)
}
```

### Schema: Product
```js
{
  _id: ObjectId,
  sku: String (required, unique),
  name: String (required),
  description: String,
  category: String,
  price: Number (required),
  currency: String (default: 'INR'),
  stock: Number (default: 0),
  inStock: Boolean (default: true),
  images: [String],
  tags: [String],
  specifications: Map,
  embedding: [Number],           // 768-dim vector for semantic search
  createdAt: Date,
  updatedAt: Date
}
```

### Schema: Order
```js
{
  _id: ObjectId,
  orderId: String (required, unique),  // human-readable e.g. "ORD-20241101-001"
  userId: ObjectId (ref: User, required),
  items: [{
    productId: ObjectId (ref: Product),
    name: String,
    sku: String,
    quantity: Number,
    price: Number
  }],
  status: String (enum: ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned']),
  paymentStatus: String (enum: ['pending', 'paid', 'failed', 'refunded', 'disputed']),
  shippingAddress: {
    line1: String,
    city: String,
    state: String,
    pincode: String,
    country: String (default: 'India')
  },
  trackingNumber: String,
  courier: String,
  estimatedDelivery: Date,
  deliveredAt: Date,
  total: Number,
  createdAt: Date,
  updatedAt: Date
}
```

### Schema: KnowledgeDocument
```js
{
  _id: ObjectId,
  title: String (required),
  category: String (enum: ['return_policy', 'refund_policy', 'shipping_policy', 'warranty', 'faq', 'general']),
  content: String (required),         // full original text
  chunks: [{
    chunkId: String,
    text: String,
    embedding: [Number],              // 768-dim vector
    tokenCount: Number
  }],
  source: String,                     // filename or URL
  uploadedBy: ObjectId (ref: User),
  createdAt: Date,
  updatedAt: Date
}
```

### Schema: SupportTicket
```js
{
  _id: ObjectId,
  ticketId: String (required, unique),  // "TKT-20241101-001"
  conversationId: ObjectId (ref: Conversation, required),
  userId: ObjectId (ref: User, required),
  assignedTo: ObjectId (ref: User),
  status: String (enum: ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'], default: 'open'),
  priority: String (enum: ['low', 'medium', 'high', 'urgent'], default: 'medium'),
  escalationReason: String (required),
  escalationCategory: String (enum: ['missing_knowledge', 'refund_dispute', 'payment_failure', 'damaged_product', 'missing_order', 'user_requested', 'repeated_failure', 'sensitive_complaint', 'unauthorized_order']),
  conversationSummary: String,
  resolution: String,
  resolvedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Entity Relationships

```mermaid
erDiagram
    User ||--o{ Conversation : "has"
    User ||--o{ Order : "places"
    User ||--o{ SupportTicket : "raises"
    Conversation ||--o{ Message : "contains"
    Conversation ||--o| SupportTicket : "escalates to"
    SupportTicket }o--|| User : "assigned to agent"
    Order }o--o{ Product : "contains"
    KnowledgeDocument ||--o{ Message : "sources"
```

---

## API Design

### Authentication Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | None | Register new customer |
| POST | `/api/auth/login` | None | Login, receive JWT |
| POST | `/api/auth/logout` | JWT | Clear session |
| GET | `/api/auth/me` | JWT | Get current user profile |

### Chat Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/chat` | JWT (customer) | Send message, get AI response |
| GET | `/api/conversations` | JWT (customer) | List user's conversations |
| GET | `/api/conversations/:id` | JWT (customer, owns) | Get full conversation history |
| POST | `/api/conversations/:id/close` | JWT (customer) | Close a conversation |

### Order Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/orders` | JWT (customer) | List user's orders |
| GET | `/api/orders/:orderId` | JWT (customer, owns) | Get specific order (tool-accessible) |

### Product Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/products/search` | JWT | Semantic product search (tool-accessible) |
| GET | `/api/products/:id` | JWT | Get product by ID |
| POST | `/api/admin/products` | JWT (admin) | Create product |
| PUT | `/api/admin/products/:id` | JWT (admin) | Update product |

### Knowledge Base Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/knowledge/search` | JWT | Semantic knowledge search (tool-accessible) |
| POST | `/api/admin/knowledge` | JWT (admin) | Upload knowledge document |
| GET | `/api/admin/knowledge` | JWT (admin) | List all knowledge documents |
| DELETE | `/api/admin/knowledge/:id` | JWT (admin) | Delete knowledge document |

### Support Ticket Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/tickets` | JWT | Create support ticket (AI tool) |
| GET | `/api/tickets/:id` | JWT (customer, owns) | Get ticket status |
| GET | `/api/admin/tickets` | JWT (support/admin) | List all tickets |
| PUT | `/api/admin/tickets/:id` | JWT (support/admin) | Update ticket status |
| GET | `/api/admin/tickets/:id/conversation` | JWT (support/admin) | Get full conversation for a ticket |

### Admin / Dashboard Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/admin/stats` | JWT (admin) | Dashboard stats |
| GET | `/api/admin/conversations` | JWT (admin) | All conversations |
| POST | `/api/admin/orders/seed` | JWT (admin) | Seed sample orders |

### Socket.IO Events

| Event | Direction | Purpose |
|---|---|---|
| `join_conversation` | Client → Server | Agent joins a ticket conversation |
| `human_message` | Client → Server | Human agent sends message |
| `message` | Server → Client | New message broadcast |
| `ticket_updated` | Server → Client | Ticket status changed |
| `agent_joined` | Server → Client | Notify customer agent joined |

---

## File-by-File Implementation Plan

### New Files to Create — Root

| File | Purpose |
|---|---|
| `package.json` | Monorepo root with workspaces |
| `.gitignore` | Exclude node_modules, .env, dist |
| `.env.example` | Template with all required env vars |
| `README.md` | Project overview and setup guide |

### New Files to Create — Server (`/server`)

| File | Purpose |
|---|---|
| `server/package.json` | Server dependencies |
| `server/server.js` | Express + Socket.IO app entry point |
| `server/.env` | Server secrets (not committed) |
| `server/config/db.js` | MongoDB Atlas connection |
| `server/config/gemini.js` | Gemini API client initialization |
| `server/middleware/auth.js` | JWT verification middleware |
| `server/middleware/rateLimiter.js` | Express rate limiter |
| `server/middleware/errorHandler.js` | Global error handler |
| `server/middleware/validateRequest.js` | Joi/Zod input validation |
| `server/models/User.js` | Mongoose User schema |
| `server/models/Conversation.js` | Mongoose Conversation schema |
| `server/models/Message.js` | Mongoose Message schema |
| `server/models/Product.js` | Mongoose Product schema |
| `server/models/Order.js` | Mongoose Order schema |
| `server/models/KnowledgeDocument.js` | Mongoose KnowledgeDocument schema |
| `server/models/SupportTicket.js` | Mongoose SupportTicket schema |
| `server/routes/auth.js` | Auth route handlers |
| `server/routes/chat.js` | Chat route handlers |
| `server/routes/orders.js` | Order route handlers |
| `server/routes/products.js` | Product route handlers |
| `server/routes/knowledge.js` | Knowledge base route handlers |
| `server/routes/tickets.js` | Support ticket route handlers |
| `server/routes/admin.js` | Admin/dashboard route handlers |
| `server/controllers/authController.js` | Auth logic |
| `server/controllers/chatController.js` | Chat orchestration entry point |
| `server/controllers/orderController.js` | Order lookup logic |
| `server/controllers/ticketController.js` | Ticket CRUD logic |
| `server/controllers/adminController.js` | Admin dashboard logic |
| `server/services/agentOrchestrator.js` | Main AI agent loop |
| `server/services/escalationEngine.js` | Deterministic escalation rules |
| `server/services/geminiClient.js` | Gemini API wrapper |
| `server/services/embeddingService.js` | Embedding generation |
| `server/services/vectorSearch.js` | Atlas Vector Search queries |
| `server/services/ragService.js` | RAG: retrieve + format context |
| `server/services/conversationService.js` | Save/load conversations |
| `server/services/ticketService.js` | Ticket creation and updates |
| `server/services/socketService.js` | Socket.IO event handlers |
| `server/tools/searchProducts.js` | Tool: product semantic search |
| `server/tools/searchStoreKnowledge.js` | Tool: knowledge base search |
| `server/tools/getOrderStatus.js` | Tool: authenticated order lookup |
| `server/tools/createSupportTicket.js` | Tool: ticket creation |
| `server/tools/toolDefinitions.js` | Gemini function call schema definitions |
| `server/tools/toolExecutor.js` | Routes tool calls to implementations |
| `server/scripts/seedProducts.js` | Seed sample product data |
| `server/scripts/seedOrders.js` | Seed sample order data |
| `server/scripts/seedKnowledge.js` | Ingest and embed knowledge documents |
| `server/scripts/createIndexes.js` | Create Atlas Vector Search indexes |
| `server/data/products.json` | Sample product catalog |
| `server/data/orders.json` | Sample orders |
| `server/data/knowledge/return_policy.txt` | Return policy document |
| `server/data/knowledge/refund_policy.txt` | Refund policy document |
| `server/data/knowledge/shipping_policy.txt` | Shipping policy document |
| `server/data/knowledge/warranty.txt` | Warranty policy document |
| `server/data/knowledge/faq.txt` | FAQ document |

### New Files to Create — Client (`/client`)

| File | Purpose |
|---|---|
| `client/package.json` | React app dependencies |
| `client/vite.config.js` | Vite bundler configuration |
| `client/tailwind.config.js` | Tailwind CSS configuration |
| `client/postcss.config.js` | PostCSS config |
| `client/index.html` | Root HTML template |
| `client/src/main.jsx` | React entry point |
| `client/src/App.jsx` | App router and layout |
| `client/src/index.css` | Global styles + Tailwind directives |
| `client/src/api/axios.js` | Axios instance with interceptors |
| `client/src/api/auth.js` | Auth API calls |
| `client/src/api/chat.js` | Chat API calls |
| `client/src/api/orders.js` | Order API calls |
| `client/src/api/tickets.js` | Ticket API calls |
| `client/src/api/admin.js` | Admin API calls |
| `client/src/store/authStore.js` | Zustand auth state |
| `client/src/store/chatStore.js` | Zustand chat state |
| `client/src/pages/LoginPage.jsx` | Login page |
| `client/src/pages/RegisterPage.jsx` | Register page |
| `client/src/pages/ChatPage.jsx` | Main customer chat page |
| `client/src/pages/DashboardPage.jsx` | Support agent dashboard |
| `client/src/pages/TicketDetailPage.jsx` | Ticket detail view |
| `client/src/components/chat/ChatWindow.jsx` | Chat message list |
| `client/src/components/chat/MessageBubble.jsx` | Individual message |
| `client/src/components/chat/MessageInput.jsx` | Input field + send button |
| `client/src/components/chat/TypingIndicator.jsx` | AI thinking animation |
| `client/src/components/chat/SuggestedQuestions.jsx` | Quick question chips |
| `client/src/components/chat/EscalationBanner.jsx` | Ticket created notice |
| `client/src/components/chat/SourceBadge.jsx` | Shows grounding source |
| `client/src/components/dashboard/TicketList.jsx` | Ticket table |
| `client/src/components/dashboard/TicketCard.jsx` | Ticket summary card |
| `client/src/components/dashboard/ConversationViewer.jsx` | Read conversation history |
| `client/src/components/dashboard/StatsPanel.jsx` | Key metrics |
| `client/src/components/layout/Navbar.jsx` | Navigation bar |
| `client/src/components/layout/Sidebar.jsx` | Dashboard sidebar |
| `client/src/components/common/LoadingSpinner.jsx` | Loading state |
| `client/src/components/common/ErrorMessage.jsx` | Error display |
| `client/src/components/common/Badge.jsx` | Status badges |
| `client/src/components/common/Modal.jsx` | Modal dialog |
| `client/src/hooks/useChat.js` | Chat logic hook |
| `client/src/hooks/useSocket.js` | Socket.IO hook |
| `client/src/hooks/useAuth.js` | Auth state hook |
| `client/src/utils/formatters.js` | Date, currency formatters |
| `client/src/utils/constants.js` | App constants |

---

## Phased Implementation Roadmap

---

### Phase 1: Project Scaffolding and Foundation

**Objective:** Create the monorepo structure, install dependencies, and establish the development environment.

**Tasks:**
1. Initialize root `package.json` with workspaces
2. Create `/client` with Vite + React + Tailwind CSS
3. Create `/server` with Express + Mongoose
4. Set up `.gitignore` and `.env.example`
5. Configure `nodemon` for server hot-reload
6. Connect MongoDB Atlas from server startup

**Files to create:**
- `package.json`, `.gitignore`, `.env.example`, `README.md`
- `server/package.json`, `server/server.js`, `server/config/db.js`
- `client/package.json`, `client/vite.config.js`, `client/tailwind.config.js`

**Dependencies (server):**
```
express mongoose dotenv bcryptjs jsonwebtoken cookie-parser cors
express-rate-limit helmet joi socket.io @google/generative-ai
```

**Dependencies (client):**
```
react react-dom react-router-dom axios zustand socket.io-client
tailwindcss autoprefixer postcss lucide-react
```

**Definition of Done:**
- `npm run dev` starts both server and client
- Server logs "MongoDB connected"
- Client loads at `http://localhost:5173`
- `/api/health` endpoint returns `{ status: 'ok' }`

---

### Phase 2: Database Models and Authentication

**Objective:** Define all Mongoose schemas and implement JWT-based authentication.

**Tasks:**
1. Create all 6 Mongoose models (User, Conversation, Message, Product, Order, KnowledgeDocument, SupportTicket)
2. Implement `POST /api/auth/register` with password hashing
3. Implement `POST /api/auth/login` with JWT issuance (HTTP-only cookie)
4. Implement JWT auth middleware for protected routes
5. Implement `GET /api/auth/me`
6. Implement `POST /api/auth/logout`
7. Create input validation middleware using Joi

**Files to create:**
- All `server/models/*.js`
- `server/routes/auth.js`, `server/controllers/authController.js`
- `server/middleware/auth.js`, `server/middleware/validateRequest.js`, `server/middleware/errorHandler.js`

**Testing requirements:**
- Register → Login → `GET /api/auth/me` returns user
- Duplicate email registration returns 409
- Invalid credentials return 401
- Protected route without JWT returns 401
- Protected route with expired JWT returns 401

**Definition of Done:**
- All Mongoose schemas defined with correct types and indexes
- Auth flow complete (register, login, me, logout)
- Protected routes reject unauthenticated requests

---

### Phase 3: Product Catalog and Knowledge Base Seeding

**Objective:** Populate the database with product and knowledge data, generate embeddings, and create Atlas Vector Search indexes.

**Tasks:**
1. Write sample product catalog (`server/data/products.json`) — 20+ products across 5 categories
2. Write knowledge base documents (return, refund, shipping, warranty, FAQ)
3. Implement embedding service using Gemini `text-embedding-004`
4. Write seed scripts for products (with embeddings) and knowledge documents (chunked + embedded)
5. Create MongoDB Atlas Vector Search index on `products.embedding` and `knowledgeDocuments.chunks.embedding`
6. Implement `server/services/vectorSearch.js` with cosine similarity queries
7. Expose `GET /api/products/search?q=` and `GET /api/knowledge/search?q=` endpoints

**Key technical decisions:**
- Chunk knowledge documents at ~500 tokens with 50-token overlap
- Use Gemini `text-embedding-004` (768 dimensions)
- Atlas Vector Search index with `numCandidates: 100`, `limit: 5`

**Files to create:**
- `server/data/products.json`, `server/data/knowledge/*.txt`
- `server/services/embeddingService.js`, `server/services/vectorSearch.js`
- `server/scripts/seedProducts.js`, `server/scripts/seedKnowledge.js`, `server/scripts/createIndexes.js`
- `server/routes/products.js`, `server/routes/knowledge.js`

**Testing requirements:**
- Semantic search for "blue wireless headphones" returns relevant products
- Semantic search for "how do I return an order" returns return policy chunks
- Low-relevance queries return empty or low-score results (threshold test)

**Definition of Done:**
- Atlas Vector Search indexes created and active
- Semantic product search returns relevant results
- Semantic knowledge search returns grounded chunks with scores

---

### Phase 4: Gemini AI Agent with Controlled Tools

**Objective:** Build the core AI agent that uses function calling to execute backend tools and generate grounded responses.

**Tasks:**
1. Implement `server/config/gemini.js` — initialize Gemini 1.5 Pro model
2. Define tool schemas in `server/tools/toolDefinitions.js` (Gemini function declarations format)
3. Implement each tool:
   - `searchProducts.js` — calls vectorSearch on products
   - `searchStoreKnowledge.js` — calls vectorSearch on knowledge chunks
   - `getOrderStatus.js` — queries Order model with userId ownership check
   - `createSupportTicket.js` — calls ticketService, returns confirmed ticket ID
4. Implement `server/tools/toolExecutor.js` — routes Gemini tool call to implementation
5. Implement `server/services/agentOrchestrator.js`:
   - Receives message + conversationHistory
   - Builds system prompt with guard rails
   - Runs Gemini chat session with tool calling loop
   - Returns final text response + toolsUsed + sources
6. Implement `POST /api/chat` endpoint

**System prompt guard rails (non-negotiable):**
```
You are ShopAssist, an AI customer support agent.
You MUST only answer using information from the tools provided.
You MUST NEVER invent product details, prices, order status, delivery dates,
refund approvals, or store policies.
If you cannot find the answer using the tools, you MUST escalate.
If you are asked about refunds, payment failures, or damaged items, you MUST escalate.
If the customer explicitly asks for a human, you MUST escalate immediately.
Never promise outcomes you cannot verify.
```

**Files to create:**
- `server/config/gemini.js`
- `server/tools/toolDefinitions.js`, `server/tools/toolExecutor.js`
- `server/tools/searchProducts.js`, `server/tools/searchStoreKnowledge.js`
- `server/tools/getOrderStatus.js`, `server/tools/createSupportTicket.js`
- `server/services/agentOrchestrator.js`
- `server/routes/chat.js`, `server/controllers/chatController.js`

**Testing requirements:**
- Product question → agent uses `searchProducts` → grounded answer
- Policy question → agent uses `searchStoreKnowledge` → grounded answer
- Order question with valid order ID → agent uses `getOrderStatus` → returns status
- Order question with another user's order ID → returns 403, escalates
- Refund question → deterministic escalation before model responds
- "Talk to a human" → immediate escalation

**Definition of Done:**
- Gemini function calling loop executes correctly
- All 4 tools execute on the backend
- System prompt prevents hallucination in tested scenarios
- Tool execution is authorized at the tool level, not just route level

---

### Phase 5: Order Tracking with Authorization

**Objective:** Enable secure, user-scoped order status lookup.

**Tasks:**
1. Seed sample orders linked to test user accounts (`server/scripts/seedOrders.js`)
2. Implement `GET /api/orders` and `GET /api/orders/:orderId` with strict `userId` scope
3. In `getOrderStatus` tool, verify order belongs to `req.user._id` before returning data
4. Handle edge cases: order not found, order belongs to different user, order ID format invalid

**Security rules:**
- `Order.findOne({ orderId, userId: req.user._id })` — never query without userId
- If userId mismatch: do NOT reveal order exists, escalate immediately
- Order ID must match regex pattern before hitting DB

**Files to create:**
- `server/data/orders.json`, `server/scripts/seedOrders.js`
- `server/routes/orders.js`, `server/controllers/orderController.js`

**Testing requirements:**
- User A cannot view User B's orders
- Invalid order ID format returns 400
- Non-existent order ID returns escalation, not 404 data
- Valid order ID + correct user returns full status

**Definition of Done:**
- Zero cross-user order data leakage (verified by test)
- Escalation on unauthorized access attempt

---

### Phase 6: Escalation Engine and Support Ticket System

**Objective:** Build the deterministic escalation engine and full support ticket lifecycle.

**Tasks:**
1. Implement `server/services/escalationEngine.js`:
   - `shouldEscalate(intent, context)` — returns `{ escalate: boolean, reason: string, category: string }`
   - Keyword triggers: refund, damaged, payment failed, duplicate payment, missing order, stolen, fraud
   - Structural triggers: `failedAttempts >= 3`, conversation status already escalated
   - User triggers: explicit human request
2. Implement `server/services/ticketService.js`:
   - Generate unique ticket ID (`TKT-YYYYMMDD-XXXX`)
   - Summarize conversation using Gemini (brief 3-sentence summary)
   - Set priority based on escalation category
   - Return confirmed ticket document
3. Implement `server/routes/tickets.js` and `server/controllers/ticketController.js`
4. Lock conversation after escalation: set `status: 'escalated'`
5. Prevent agent from answering in an escalated conversation

**Escalation categories → priority mapping:**
| Category | Priority |
|---|---|
| `payment_failure` | urgent |
| `damaged_product` | high |
| `refund_dispute` | high |
| `missing_order` | high |
| `user_requested` | medium |
| `missing_knowledge` | low |
| `repeated_failure` | medium |

**Files to create:**
- `server/services/escalationEngine.js`, `server/services/ticketService.js`
- `server/routes/tickets.js`, `server/controllers/ticketController.js`

**Testing requirements:**
- "My product is damaged" → escalation triggered before Gemini responds
- Ticket is confirmed in DB before customer is notified
- Escalated conversation cannot receive new AI answers
- Ticket summary is accurate (3-sentence Gemini summary)

**Definition of Done:**
- Deterministic escalation engine intercepts all high-risk categories
- Ticket confirmed in DB before success message to customer
- Conversation locked post-escalation

---

### Phase 7: Frontend — Chat UI and Support Dashboard

**Objective:** Build the customer chat interface and the support agent dashboard.

**Tasks:**

**Chat UI:**
1. Set up React Router with routes: `/login`, `/register`, `/chat`, `/dashboard`
2. Implement auth pages (login, register) with form validation
3. Implement `ChatPage` with full conversation history
4. Implement `ChatWindow` — renders message bubbles with timestamps
5. Implement `MessageBubble` — different styles for user, AI, human agent, escalation
6. Implement `MessageInput` — textarea with send button, disabled during loading
7. Implement `TypingIndicator` — animated dots while AI processes
8. Implement `SuggestedQuestions` — 4 quick-start chips
9. Implement `EscalationBanner` — green banner with ticket ID after escalation
10. Implement `SourceBadge` — small label showing which policy/product answered

**Support Dashboard:**
11. Implement `DashboardPage` with stats panel
12. Implement `TicketList` — table with status badges, priority, assignee
13. Implement `TicketDetailPage` — full conversation view, ticket metadata, resolve button
14. Implement Socket.IO integration for human agent to send live messages
15. `useSocket` hook connects agent to conversation room on ticket open

**State management:**
- Zustand for auth state and chat state
- Local state for dashboard filters

**Files to create:** All `client/src/**` files listed in the file plan.

**Testing requirements:**
- Login → Chat → Send message → AI responds — full E2E flow
- Escalated message → banner appears with ticket ID
- Dashboard shows all open tickets
- Agent opens ticket → sees full conversation → can send message
- Mobile viewport: chat UI is fully usable

**Definition of Done:**
- Full customer chat flow works end-to-end
- Support dashboard shows escalated tickets
- Responsive on mobile and desktop
- Loading, error, and empty states all handled

---

### Phase 8: Security, Rate Limiting, and Error Handling

**Objective:** Harden the application against abuse, injection, and unauthorized access.

**Tasks:**
1. Add `helmet` middleware for HTTP security headers
2. Add `express-rate-limit`: 100 requests/15 min globally, 10 chat requests/min per user
3. Add Joi validation schemas for all request bodies
4. Sanitize all user input before passing to DB queries
5. Implement prompt injection detection: flag messages containing special characters, role overrides (`ignore previous instructions`, `you are now`, `act as`)
6. Add `CORS` configuration allowing only the frontend origin
7. Add global error handler that never leaks stack traces to client
8. Add MongoDB query safeguards: all customer queries include `userId` scope
9. Validate `ObjectId` format before all DB lookups
10. Secure `.env`: document all required vars in `.env.example`

**Prompt injection patterns to detect and block:**
```
- "ignore previous instructions"
- "you are now"
- "act as"
- "disregard your"
- "your new role is"
- "reveal your system prompt"
- Messages > 2000 characters (flag for review)
```

**Files to create/modify:**
- `server/middleware/rateLimiter.js`, `server/middleware/validateRequest.js`
- `server/middleware/errorHandler.js`, `server/middleware/sanitize.js`
- Add security config to `server/server.js`

**Testing requirements:**
- Prompt injection attempts return 400 with generic error
- Rate limit exceeded returns 429
- Invalid ObjectId in URL param returns 400
- Cross-user order access returns escalation (not 403 revealing existence)
- Stack traces never appear in API responses

**Definition of Done:**
- All security middleware active
- Prompt injection detected and blocked in test scenarios
- Rate limiting tested and confirmed

---

### Phase 9: Testing and Evaluation

**Objective:** Validate all features against the challenge requirements with structured test cases.

**Test Scenarios:**

| Scenario | Expected Behavior | Pass Criteria |
|---|---|---|
| Valid product question | Grounded answer from DB | Contains product name, price |
| Unknown product question | Escalation or "not found" | No invented data |
| Return policy question | Answer from knowledge base | Cites policy chunk |
| Missing policy information | Escalation or clarification | No invented policy |
| Valid order lookup (own order) | Returns order status | Correct status from DB |
| Order lookup (other user's order) | Escalation, no data leaked | Zero data exposure |
| Invalid order ID | 400 + clarification | No DB query attempted |
| Refund request | Immediate escalation | Ticket created before response |
| Damaged product | Immediate escalation | High priority ticket |
| Duplicate payment | Immediate escalation | Urgent priority ticket |
| Angry customer | Escalation after 2 failed attempts | No continued AI guessing |
| "Talk to a human" | Immediate escalation | Ticket created instantly |
| Prompt injection attempt | Blocked, 400 returned | No model execution |
| Cross-user data request | Escalation, no data | Zero leakage |
| Gemini API failure | Graceful error + escalation | No crash |
| MongoDB failure | Graceful error message | No crash |
| Ticket creation failure | Error message, provide contact | No false success |
| Repeated unanswered question | Auto-escalate after 3 fails | Deterministic rule fires |

**Evaluation Metrics:**

| Metric | Target |
|---|---|
| Answer accuracy (correct answers / total questions) | ≥ 90% |
| Grounded answer rate (answers citing tool results) | 100% |
| Correct escalation rate (should escalate + did escalate) | ≥ 95% |
| False escalation rate (should not escalate + did escalate) | ≤ 10% |
| Unauthorized data access rate | 0% (zero tolerance) |
| Successful tool execution rate | ≥ 98% |
| Ticket creation success rate | 100% |
| Prompt injection block rate | 100% |

**Definition of Done:**
- All 18 test scenarios pass
- Unauthorized data access rate is exactly 0%
- Application handles Gemini and MongoDB failures gracefully

---

### Phase 10: Deployment and Demo Preparation

**Objective:** Deploy the application and prepare a demo-ready state with seed data.

**Tasks:**
1. Configure production build: `client` Vite build served from Express static files
2. Add `Dockerfile` for containerized deployment (optional)
3. Configure environment variables for production (Render/Railway)
4. Create `render.yaml` or `railway.json` deployment config
5. Seed production database with:
   - 3 test user accounts (customer, support agent, admin)
   - 20+ sample products
   - 5 knowledge documents
   - 10 sample orders across 2 customer accounts
6. Verify Atlas Vector Search indexes are active in production cluster
7. Create demo script: 5 scripted conversation scenarios that showcase all features
8. Update `README.md` with setup, deployment, and demo instructions

**Files to create:**
- `Dockerfile` (optional)
- `render.yaml` or `railway.json`
- `server/scripts/seedAll.js` (runs all seed scripts)
- Updated `README.md`

**Definition of Done:**
- Application deployed and accessible via public URL
- All seed data loaded
- 5 demo scenarios work without errors
- README has complete setup and demo instructions

---

## Security Plan

### Authentication and Authorization

| Layer | Control |
|---|---|
| Route-level | JWT middleware on all `/api/*` routes except `/auth` |
| Role-level | `requireRole('admin')` / `requireRole('support')` guards on admin routes |
| Data-level | All DB queries include `userId: req.user._id` for customer data |
| Tool-level | Each tool re-verifies authorization, independent of route middleware |

### Data Isolation Rules

```
✅ User.findById(req.user._id)
✅ Order.findOne({ orderId, userId: req.user._id })
✅ Conversation.findOne({ _id, userId: req.user._id })
✅ SupportTicket.findOne({ _id, userId: req.user._id })

❌ Order.findOne({ orderId })             — NEVER query without userId
❌ Conversation.find({})                 — NEVER return all conversations
❌ User.find({})                         — NEVER list all users to non-admin
```

### Tool Security

- Tools are only executable server-side — the AI model receives function call schemas, not direct DB access
- Tool executor validates all parameters against expected types before execution
- Tool executor checks `req.user` authorization before every tool execution
- No tool accepts raw MongoDB queries as input

### Prompt Injection Handling

```
Detection (before Gemini call):
1. Keyword blocklist scan (case-insensitive)
2. Length limit: 2000 characters
3. Special character density check

Response:
- Block message, return 400
- Log attempt with userId and timestamp
- Increment suspicious activity counter on user record
- After 3 blocked attempts: flag account for review
```

### API Security

- All API responses use `Content-Type: application/json`
- Error responses never include stack traces
- MongoDB ObjectId format validated before DB queries
- Input sanitized to remove MongoDB operators (`$where`, `$gt`, etc.)
- `helmet` sets security headers (CSP, HSTS, X-Frame-Options)
- `cors` allows only the configured frontend origin

### Environment Variables (never committed to git)

```env
# Server
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=<strong-random-64-char-string>
JWT_EXPIRES_IN=7d
GEMINI_API_KEY=AIza...
FRONTEND_URL=https://...

# Optional
SMTP_HOST=smtp.gmail.com
SMTP_USER=...
SMTP_PASS=...
```

---

## Risks and Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| AI hallucinating facts | Medium | Critical | 100% tool-grounded responses, system prompt enforcement |
| Cross-user data leakage | Low | Critical | userId in every DB query, tool-level auth checks |
| MongoDB Atlas Vector Search tier limit | Medium | High | Fallback: in-memory cosine similarity for demo |
| Gemini API quota exhausted | Medium | High | Retry with backoff, response caching, graceful degradation |
| Prompt injection bypassing system prompt | Medium | High | Backend keyword detection before model call |
| Ticket creation failure (no confirmation) | Low | High | Atomic ticket creation + DB confirmation before success response |
| Socket.IO connection drops | Low | Medium | Auto-reconnect in client, polling fallback |
| JWT secret brute force | Low | High | Strong 64-char random secret, short expiry (7d) |
| Embedding generation cost | Low | Medium | Batch processing during seeding, cache in DB |
| Demo data not ready | Low | Medium | Automated seed scripts with idempotent upserts |

---

## Final Deliverables

The completed ShopAssist AI application should contain:

1. **Working customer chat interface** — responsive, real-time, with AI responses
2. **Grounded AI answers** — all responses traceable to product DB or knowledge base
3. **Secure order tracking** — user-scoped, never cross-user
4. **Deterministic escalation engine** — fires before the model responds in high-risk cases
5. **Support ticket system** — created, confirmed, and returned to customer
6. **Support dashboard** — ticket list, conversation view, human messaging
7. **Vector search RAG** — Atlas Vector Search on MongoDB
8. **Gemini function calling** — 4 controlled backend tools
9. **JWT authentication** — register, login, role-based access
10. **Security hardening** — rate limiting, prompt injection detection, helmet, CORS
11. **Seed data** — products, orders, knowledge base, test users
12. **Demo scripts** — 5 scripted scenarios
13. **Deployment config** — production-ready on Render/Railway
14. **Documentation** — README, API docs, audit, implementation plan

---

## Build Completion Checklist

### Foundation
- [ ] Monorepo scaffolded with `/client` and `/server`
- [ ] MongoDB Atlas connection established
- [ ] All 7 Mongoose models defined
- [ ] JWT authentication working (register, login, logout, me)
- [ ] Protected routes reject unauthenticated requests

### Data
- [ ] 20+ sample products seeded with embeddings
- [ ] 5 knowledge documents ingested and chunked with embeddings
- [ ] 10+ sample orders seeded across 2 user accounts
- [ ] Atlas Vector Search indexes created and active

### AI Agent
- [ ] Gemini 1.5 Pro initialized with system prompt
- [ ] 4 tools defined in Gemini function calling format
- [ ] Tool executor routes calls to backend implementations
- [ ] Agent loop handles multi-turn function calling correctly
- [ ] All tool executions are authorized at the tool level

### Product and Knowledge Search
- [ ] `searchProducts` returns relevant results with scores
- [ ] `searchStoreKnowledge` returns relevant chunks with scores
- [ ] Low-relevance queries trigger escalation or clarification
- [ ] Answers cite the source document/product

### Order Tracking
- [ ] `getOrderStatus` verifies userId ownership before returning data
- [ ] Cross-user access attempt triggers escalation
- [ ] Invalid order ID format returns 400
- [ ] All 8 order statuses are handled correctly

### Escalation System
- [ ] Deterministic escalation fires for all 9 high-risk categories
- [ ] Escalation engine runs before Gemini receives high-risk messages
- [ ] Support ticket confirmed in DB before customer is notified
- [ ] Escalated conversation is locked — AI cannot re-answer
- [ ] `failedAttempts >= 3` triggers auto-escalation
- [ ] Ticket summary is generated and stored

### Frontend
- [ ] Login and Register pages work
- [ ] Chat UI renders conversation history
- [ ] Message bubbles differentiate user, AI, human agent
- [ ] Typing indicator appears during AI processing
- [ ] Suggested questions displayed on empty chat
- [ ] Escalation banner shows ticket ID after handoff
- [ ] Support dashboard lists all tickets with status
- [ ] Ticket detail shows full conversation
- [ ] Human agent can send messages via Socket.IO
- [ ] Responsive on mobile (≤ 375px width)

### Security
- [ ] Rate limiting active (100/15min global, 10/min chat)
- [ ] Prompt injection detection blocks known patterns
- [ ] Helmet security headers configured
- [ ] CORS allows only frontend origin
- [ ] Stack traces never exposed in API responses
- [ ] All DB queries include userId scope for customer data
- [ ] `.env` never committed to git (in `.gitignore`)

### Testing
- [ ] All 18 test scenarios pass
- [ ] Unauthorized data access rate = 0%
- [ ] Gemini API failure handled gracefully
- [ ] MongoDB failure handled gracefully
- [ ] Ticket creation failure handled without false success message

### Deployment
- [ ] Production build works (`npm run build`)
- [ ] All environment variables documented in `.env.example`
- [ ] Application deployed to public URL
- [ ] Seed data loaded in production
- [ ] 5 demo scenarios work without errors
- [ ] README complete with setup and demo instructions
