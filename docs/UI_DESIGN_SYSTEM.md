# ShopAssist AI — UI Design System Specification

> **Version:** 1.0  
> **Direction:** Calm, functional, commercial customer-support workspace (inspired by Linear, Stripe Dashboard, Intercom, and Shopify Admin — restrained, neutral, high-signal).

---

## 1. Design Principles

- **Restrained & Functional:** Subtle `1px` borders over drop shadows; zero gradients, zero glassmorphism, zero glowing effects.
- **Information-Dense, Not Empty:** Compact spacing, readable tables, and split-pane layouts instead of oversized hero sections or repeated cards.
- **Consistent Visual Grammar:** Every button, input, table, badge, and empty state shares the same radius, border, and typography tokens.
- **Authentic Data Only:** All metrics, tables, and lists come directly from backend APIs. Zero fake charts or placeholder customer data.
- **Consistent Iconography:** `lucide-react` (`16px` / `18px`, `strokeWidth={1.75}`) exclusively. No emojis or decorative robot/AI illustrations.

---

## 2. Color Tokens

| Token | Hex / Tailwind | Usage |
|---|---|---|
| App Canvas | `#F8FAFC` (`slate-50`) | Page background |
| Surface | `#FFFFFF` (`white`) | Panels, tables, sidebar, composer |
| Subtle Surface | `#F1F5F9` (`slate-100`) | Hover states, table headers, secondary controls |
| Hairline Border | `#E2E8F0` (`slate-200`) | All panel, table, and input borders |
| Text Primary | `#0F172A` (`slate-900`) | Headings, primary copy, active nav |
| Text Secondary | `#475569` (`slate-600`) | Labels, table cells, descriptions |
| Text Muted | `#64748B` (`slate-500`) | Timestamps, metadata, placeholders |
| Brand Accent | `#0F766E` (`teal-700`) | Primary buttons, active indicators, customer bubble |
| Brand Hover | `#115E59` (`teal-800`) | Primary button hover |
| Brand Tint | `#F0FDFA` (`teal-50`) | Active sidebar item, subtle highlight |

### Semantic Status Colors (Used Strictly for Meaning)

| Status | Text | Background | Border |
|---|---|---|---|
| Escalated / Waiting / Warning | `#B45309` (`amber-700`) | `#FFFBEB` (`amber-50`) | `#FDE68A` (`amber-200`) |
| Human Agent / Resolved / Paid | `#047857` (`emerald-700`) | `#ECFDF5` (`emerald-50`) | `#A7F3D0` (`emerald-200`) |
| Urgent / Failed / Destructive | `#BE123C` (`rose-700`) | `#FFF1F2` (`rose-50`) | `#FECDD3` (`rose-200`) |
| Open / In Progress / Shipped | `#1D4ED8` (`blue-700`) | `#EFF6FF` (`blue-50`) | `#BFDBFE` (`blue-200`) |
| Neutral / Closed | `#475569` (`slate-600`) | `#F1F5F9` (`slate-100`) | `#E2E8F0` (`slate-200`) |

---

## 3. Typography & Radius

- **Font Stack:** `Inter`, system-ui, `-apple-system`, sans-serif; `JetBrains Mono` / `ui-monospace` for IDs (`ORD-...`, `TKT-...`, `SKU`).
- **Scale:**
  - Page Header: `18px` (`text-lg font-semibold tracking-tight text-slate-900`)
  - Panel / Section Header: `14px` (`text-sm font-semibold text-slate-900`)
  - Body / Chat Message: `14px` (`text-sm leading-relaxed`)
  - Table Cell / Form Label: `13px` (`text-[13px]`)
  - Metadata / Timestamp / Badge: `11px–12px` (`text-xs`)
- **Border Radius:**
  - `rounded-md` (`6px`): Buttons, inputs, badges, nav items, dropdowns
  - `rounded-lg` (`8px`): Panels, tables, message containers, dialogs

---

## 4. Layout Architecture

- **Auth Pages (`/login`, `/register`):** Centered single-column form (`max-w-sm`) on `#F8FAFC` canvas with clean `1px` bordered white panel.
- **Authenticated App Shell (`AppShell`):**
  - Desktop: Fixed `224px` left sidebar + fluid main workspace.
  - Mobile: Compact `52px` top bar with slide-over navigation drawer.
- **Customer Chat (`/chat`):** Split-pane with collapsible `256px` conversation history rail + chat workspace (message stream, inline escalation bar, bottom composer).
- **Customer Orders (`/orders`) & Tickets (`/tickets`):** Full-width header + filter tabs + clean data table + detail side panel.
- **Support Agent Workspace (`/dashboard`, `/tickets/:id`):**
  - `/dashboard`: 4-metric compact summary bar + search/filter toolbar + ticket queue table.
  - `/tickets/:id`: 2-column split-pane (left: conversation transcript + live Socket.IO agent reply composer; right: `320px` ticket context & status transition controls).
- **Admin Overview (`/admin`):** Role-guarded (`admin` only) with real backend stats, conversation audit table, and catalog/knowledge summary.
