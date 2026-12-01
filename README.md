# ShopAssist AI

> **India AI Open — AI Engineer Build Challenge**  
> _"A support agent that knows when to stop."_

ShopAssist is a full-stack AI customer support application built with the MERN stack and Google Gemini. It answers customer questions about products, store policies, and orders — and intelligently escalates to human support when it cannot safely resolve an issue.

---

## Features

- 💬 **AI Chat** — Powered by Gemini 1.5 Pro with function calling
- 🔍 **RAG Search** — MongoDB Atlas Vector Search over products and store policies  
- 📦 **Order Tracking** — Secure, user-scoped order status lookup
- 🚨 **Intelligent Escalation** — Deterministic rules stop the AI before it guesses
- 🎫 **Support Tickets** — Auto-created on escalation with conversation summary
- 🖥️ **Support Dashboard** — Human agents see tickets and join conversations
- 🔒 **JWT Auth** — Secure customer and agent authentication

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Zustand |
| Backend | Node.js 18+, Express 4, Socket.IO |
| Database | MongoDB Atlas (Mongoose) |
| Vector Search | MongoDB Atlas Vector Search |
| AI | Google Gemini 1.5 Pro + text-embedding-004 |
| Auth | JWT (HTTP-only cookies) |

---

## Prerequisites

- Node.js ≥ 18.0.0
- npm ≥ 9.0.0
- MongoDB Atlas account (free tier M0 or M10+ for Vector Search)
- Google Gemini API key ([Get one here](https://aistudio.google.com/app/apikey))

---

## Setup

### 1. Clone the repository

```bash
git clone <repo-url>
cd shopAssist-Ai
```

### 2. Install dependencies

```bash
npm install
npm install --workspace=server
npm install --workspace=client
```

### 3. Configure environment variables

```bash
cp .env.example server/.env
```

Edit `server/.env` and fill in:
- `MONGODB_URI` — your MongoDB Atlas connection string
- `GEMINI_API_KEY` — your Google Gemini API key
- `JWT_SECRET` — a strong 64-character random hex string

Generate a JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 4. Seed the database

```bash
# Run all seed scripts
node server/scripts/seedAll.js
```

### 5. Create MongoDB Atlas Vector Search indexes

Follow the instructions in `server/scripts/createIndexes.js`  
Or run: `node server/scripts/createIndexes.js`

### 6. Start development servers

```bash
npm run dev
```

- Backend: http://localhost:5000
- Frontend: http://localhost:5173
- Health check: http://localhost:5000/api/health

---

## Project Structure

```
shopAssist-Ai/
├── client/                    # React frontend
│   └── src/
│       ├── api/               # Axios API calls
│       ├── components/        # UI components
│       ├── hooks/             # Custom hooks
│       ├── pages/             # Page components
│       ├── store/             # Zustand state
│       └── utils/             # Helpers
├── server/                    # Express backend
│   ├── config/                # DB and AI configuration
│   ├── controllers/           # Route handlers
│   ├── data/                  # Seed data
│   ├── middleware/            # Auth, rate limiting, validation
│   ├── models/                # Mongoose schemas
│   ├── routes/                # Express routes
│   ├── scripts/               # Seed and setup scripts
│   ├── services/              # Business logic
│   └── tools/                 # AI agent tools
└── docs/                      # Planning documents
```

---

## Demo Accounts (after seeding)

| Role | Email | Password |
|---|---|---|
| Customer | customer1@demo.com | Demo1234! |
| Customer | customer2@demo.com | Demo1234! |
| Support Agent | agent@demo.com | Demo1234! |
| Admin | admin@demo.com | Demo1234! |

---

## Demo Scenarios

1. **Product question** — Ask "What wireless headphones do you sell?"
2. **Policy question** — Ask "What is your return policy?"
3. **Order tracking** — Ask "Where is my order ORD-2024-001?"
4. **Escalation trigger** — Ask "I want a refund for my damaged product"
5. **Human request** — Say "I need to speak to a human agent"

---

## Documentation

- [Implementation Plan](./docs/IMPLEMENTATION_PLAN.md)
- [Repository Audit](./docs/REPOSITORY_AUDIT.md)
- [Implementation Status](./docs/IMPLEMENTATION_STATUS.md)
