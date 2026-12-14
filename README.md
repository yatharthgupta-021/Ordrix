<<<<<<< HEAD
# PULSEBITE OPS — `FOOD_DELIVERY_DB` Full-Stack DBMS Operations Platform

A production-grade full-stack **Food Delivery & Live Order Tracking Database Management System (`FOOD_DELIVERY_DB`)** built with **React (Vite + Tailwind CSS)**, **Node.js (Express + `mysql2/promise`)**, and **MySQL 8.0**.

---

## 1. Architecture & Highlights

- **15 Normalized (3NF) Tables** (`InnoDB`, `utf8mb4`), `CHECK` constraints, `UNIQUE` constraints, `FOREIGN KEY` actions (`CASCADE` / `RESTRICT`), **8 Secondary Performance Indexes**, **2 Database Views** (`v_live_order_board`, `v_wrong_address_audit`), and **3 MySQL 8.0 Triggers** (`trg_orders_after_insert`, `trg_orders_after_update`, `trg_feedback_after_insert`).
- **3-Tier Deterministic Seeding**:
  - `compact`: Exact 9-order / 141-row report baseline (`Q1–Q10` match printed report 1-for-1).
  - `large`: 36-order Chennai demo (~550 rows, preserving IDs 1–9).
  - `scale` *(default)*: ~3,700+ rows / 250 orders across 90 days & 18 Chennai neighborhoods via deterministic Mulberry32 PRNG (`server/src/seedScale.js`), including 18 wrong-address geo-fence mismatch cases.
- **Live SQL Spy Drawer**: Intercepts `_sqlLogs` from every API response (including failed constraint tests) and streams syntax-highlighted SQL, bound `?` parameters, execution time (`ms`), and row counts.

---

## 2. Prerequisites

- **Node.js** 18+ and **npm**
- **MySQL Server 8.0** running locally on `127.0.0.1:3306`

---

## 3. Local Setup & Installation

1. **Install all dependencies (root, server, client):**
   ```bash
   npm run install:all
   ```

2. **Configure MySQL credentials:**
   Copy `server/.env.example` to `server/.env` and set your `DB_PASSWORD` (leave blank if your local MySQL root user has no password):
   ```env
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=FOOD_DELIVERY_DB
   PORT=5000
   ```

3. **Initialize `FOOD_DELIVERY_DB` (Default Scale Tier — ~3,700+ rows):**
   ```bash
   npm run db:setup:scale
   ```
   Optional tiers:
   - Exact 9-order compact report dataset: `npm run db:setup:compact`
   - 36-order Chennai demo dataset: `npm run db:setup:large`

4. **Start the full-stack platform (Express API on `:5000` + Vite React on `:5173`):**
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 4. Viva Demonstration Runbook

1. **Module 1 — Command Center (`/`)**: Toggle `7D / 30D / 90D / All` across 4 Recharts visualizations, inspect the Live Incident Ticker, and click any row in Recent Orders for relational line-item & timeline inspection.
2. **Module 2 — Storefront & Atomic Checkout (`/storefront`)**: Filter by Active/Veg/Max Price/Cuisine, add dishes, optionally quick-add an address, and test both normal `BEGIN...COMMIT` checkout and **Simulate Failed Payment**.
3. **Module 3 — Live Tracking & Fleet Map (`/tracking`)**: Switch scoped map tabs (`Live Active`, `Mismatch Hotspots`, `Delivered`, `All`), advance an order's 7-step lifecycle (auto-logged by `trg_orders_after_update`), assign a delivery partner, and simulate GPS pings.
4. **Module 4 — Geo-Fence Guard (`/verification`)**: Use **Simulate Accurate Drop (15m)** vs **Simulate Wrong-Address (320m)** presets to inspect Haversine drift & OTP enforcement, then escalate mismatches to `WRONG_ADDRESS` complaints.
5. **Module 5 — Entity CRUD (`/entities`)**: Paginated management across Customers (+inline `CUSTOMER_PHONE`), Addresses, Restaurants (+inline `RESTAURANT_CUISINE`), Menu Items, and Delivery Partners, including FK-protected deletes (`1451`).
6. **Module 6 — Support & Ratings (`/support`)**: Progress complaints to `RESOLVED` (`resolved_at = NOW()`) and submit feedback to trigger live `RESTAURANT.rating` recalculation (`trg_feedback_after_insert`).
7. **Module 7 — DBMS Viva Mode (`/workbench`)**: Run `Q1–Q10` with `EXPLAIN` plans & CSV export, execute the 4 live MySQL constraint tests (`1062`, `1451`, `3819`), and switch between `Compact`, `Standard`, and `Scale` datasets on demand.
=======
# Ordrix
>>>>>>> a5b4fe8ff46f73b3708958b1fa99f74333b64b1f
