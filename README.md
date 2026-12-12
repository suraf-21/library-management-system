# LibraCore 📚

A full-stack library catalog, inventory, circulation, fines, notifications, and reporting platform built with **TypeScript**, **Node.js**, **Express**, **Prisma**, **PostgreSQL**, **React**, **Vite**, and **Tailwind CSS**.

Designed around clear role boundaries, transactional database integrity (`prisma.$transaction`), a public reader catalog, a personal **Member Portal**, and a multi-module **Staff Operations Dashboard**.

## ✨ Key Features & Architectural Capabilities

### 1. 📖 Public Catalog & Book Discovery (`/`, `/books`, `/books/:id`, `/categories`)
- **Catalog Search & Filtering:** Search books by title, ISBN, or metadata and browse category groupings across the public storefront.
- **Live Copy Availability:** Inspect per-book availability counts and individual physical shelf copy statuses (`AVAILABLE`, `BORROWED`, `RESERVED`, `DAMAGED`, `LOST`).
- **Cover Image Serving:** Upload book covers via `POST /api/books/:id/cover` using `multer` (`backend/uploads/covers/`) and serve them statically through `/uploads`.
- **Reservation Action:** Signed-in members can place reservations directly from `/books/:id` when copies are unavailable or held.

### 2. 👤 Member Portal (`/portal`)
- **Active Loans & Self-Service Renewals:** View current checkouts, due dates, overdue badges, and renew eligible loans when no reservation queue is waiting.
- **Reservation Queue Tracking:** Monitor queue position (`#1`, `#2`, ...) and status (`PENDING`, `READY_FOR_PICKUP`, `FULFILLED`, `CANCELLED`, `EXPIRED`) or cancel active holds.
- **Fines & Notifications:** Inspect fine balances (`UNPAID`, `PARTIALLY_PAID`, `PAID`, `WAIVED`) and mark notifications as read.
- **Borrowing History:** Review completed returns and historical loan records.

### 3. 🛠️ Staff Operations Dashboard (`/dashboard`)
- **Circulation Workbench (`/dashboard/circulation`):** Issue loans by physical copy code with eligibility checks (active member status, active loan limits, overdue blocks, and reservation holds), process returns with optional condition notes, and automatically promote the next queued reservation.
- **Books & Physical Copies (`/dashboard/books`, `/dashboard/copies`):** Create/edit books, attach cover images, and manage individual shelf copies.
- **Authors, Categories & Members (`/dashboard/authors`, `/dashboard/categories`, `/dashboard/members`):** Maintain catalog taxonomies and member profiles.
- **Fines & Notifications (`/dashboard/fines`):** Assess overdue fines (`POST /api/fines/assess`), record full/partial payments (`POST /api/fines/:id/pay`), waive fines (`POST /api/fines/:id/waive`), and send member notices (`POST /api/notifications/send`).
- **Reports & Audit Trail (`/dashboard/reports`):** View live KPIs (available copies, active loans, overdue loans, outstanding fines) alongside overdue loan lists and recent `AuditLog` entries.

### 4. 🔐 Security & Role-Based Access Control (RBAC)
- **Cookie & Session Auth:** Password hashing, authenticated session cookies, and `GET /api/auth/me` profile hydration.
- **Role Enforcement:** Granular middleware (`requireAuth`, `requireRole`) isolating `MEMBER`, `LIBRARIAN`, and `ADMIN` routes (`401` when unauthenticated, `403` when unauthorized).
- **Hardening Controls:** Helmet security headers, `trust proxy` support, authentication rate limiting (`429 RATE_LIMIT_EXCEEDED`), and production `JWT_SECRET` startup validation.

---

## 🛠️ Tech Stack & Design System

- **Backend Runtime & API:** Node.js + Express + TypeScript (`tsc -p tsconfig.json`)
- **Database & ORM:** PostgreSQL + Prisma Client + transactional `prisma.$transaction` workflows + idempotent seeding (`backend/prisma/seed.ts`)
- **Testing:** Vitest + Supertest integration & RBAC/E2E test suites
- **Frontend Framework:** React + TypeScript + Vite (`tsc -b && vite build`) + TanStack Query + React Router
- **Styling & UI:** Tailwind CSS + Lucide React icons + warm editorial/dashboard surfaces

---

## 🚀 Getting Started Locally (Windows CMD)

### Prerequisites
- **Node.js** (v18+ or v20+ recommended) and **npm**
- **PostgreSQL** running locally or on a cloud host (such as Neon)

### 1. Clone the Repository
```cmd
git clone [https://github.com/suraf-21/library-management-system.git](https://github.com/suraf-21/library-management-system.git)
cd library-management-system
npm install


How to Sign In (Admin, Librarian & Member)
Default seeded credentials are defined in backend/prisma/seed.ts:

Admin Login:

Email: admin@libracore.local

Password: Password123!

Librarian Login:

Email: librarian@libracore.local

Password: Password123!

Member Login:

Email: member1@libracore.local

Password: Password123!