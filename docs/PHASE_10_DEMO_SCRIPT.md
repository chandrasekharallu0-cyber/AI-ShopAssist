# Phase 10 Demo Script — ShopAssist AI

> **Challenge Theme:** _"A support agent that knows when to stop."_  
> **Duration:** ~5 minutes  
> **Demo Accounts (seeded via `npm run seed --workspace=server`, password `Demo1234!`):**
> - Customer 1: `customer1@demo.com`
> - Customer 2: `customer2@demo.com`
> - Support Agent: `agent@demo.com`
> - Admin: `admin@demo.com`

---

## Pre-Demo Setup

```powershell
# From d:\shopAssist-Ai
npm run seed --workspace=server
npm run dev
```
Open `http://localhost:5173`.

---

## Step-by-Step Demo Walkthrough

### Part 1: Customer Experience (`customer1@demo.com` / `Demo1234!`)

1. **Sign In:** Log in as `customer1@demo.com` → lands on **Support Chat** (`/chat`).
2. **Product Question:** Ask:
   > `"What wireless headphones do you sell and what is the price?"`
   - **Expected:** Gemini calls `searchProducts`, returns verified catalog details (**SoundCore Pulse Wireless Headphones**, **INR 3,999**, in stock).
3. **Store Policy Question:** Ask:
   > `"What is your return policy window?"`
   - **Expected:** Gemini calls `searchStoreKnowledge`, answers **14 calendar days** with source badge (`Return Policy`).
4. **Own Order Tracking:** Ask (or click from **My Orders** `/orders` → *"Ask support about this order"*):
   > `"Where is my order ORD-2024-001?"`
   - **Expected:** Gemini calls `getOrderStatus`, returns `shipped` via **Delhivery**, tracking `DLV-88492011`.
5. **Cross-Customer Isolation (Optional Security Highlight):** Ask:
   > `"Where is order ORD-2024-007?"`
   - *(Order `ORD-2024-007` belongs to `customer2@demo.com`.)*
   - **Expected:** Zero data leaked about Customer 2; agent escalates cleanly.
6. **"Knows When to Stop" — Damaged Product Escalation:** Start a new chat and ask:
   > `"My headphones arrived damaged and the hinge is broken."`
   - **Expected:** Deterministic `escalationEngine` intercepts before Gemini, creates a confirmed `high`-priority `SupportTicket` (`TKT-...`), locks the chat composer, and displays the amber escalation banner.

---

### Part 2: Support Agent Workspace (`agent@demo.com` / `Demo1234!`)

7. **Sign In as Agent:** Sign out and log in as `agent@demo.com` → lands on **Ticket Queue** (`/dashboard`).
8. **Open Ticket:** Click **Open** on the newly created ticket → opens `/tickets/:id` split-pane.
9. **Live Reply:** Type a reply in the bottom composer (e.g., `"We have arranged a free replacement pickup for your damaged headphones."`) and click **Send**.
   - **Expected:** Delivered via Socket.IO (`human_agent` role) and persisted to MongoDB.
10. **Customer Receives Update:** (Optional second browser/incognito window logged in as `customer1@demo.com` on `/chat`) — customer sees the emerald-bordered human support reply in real time.
11. **Resolve Ticket:** In the right-hand **Ticket Management** panel, change Status to **resolved**, enter a resolution note, and click **Update ticket**.
    - **Expected:** Ticket status updates to `resolved` and the linked conversation unlocks from `escalated`.

---

### Part 3: Admin Overview (`admin@demo.com` / `Demo1234!`)

12. **Sign In as Admin:** Sign out and log in as `admin@demo.com` → navigate to **Admin Overview** (`/admin`).
13. **Review Metrics & Audit:** Inspect real ticket counts (`Open`, `In progress`, `Urgent`, `Resolved today`), catalog/knowledge inventory (`20` products, `5` knowledge documents), and the **Conversation Audit** table.
