# Walkthrough: Multi-User & Financial Tracker Monolith

We have successfully extended the Daily Home Expense Tracker monolith (Next.js 16.2 App Router, Tailwind CSS v4, MongoDB/Mongoose) with a real multi-user account registry, bcryptjs-hashed security, granular module permissions, and complete financial extension packages (Income, Savings Goals, and Peer Loans).

---

## 🛠️ Technology Stack & Architectures

1. **Core Framework**: Next.js 16.2 (App Router) using Turbopack for lightning-fast compilation.
2. **Database Engine**: MongoDB via Mongoose ODM.
3. **Security Architecture**:
   - Password Hashing: `bcryptjs` for secure password salts.
   - Session Tokens: Signed JWTs containing user ID, username, role, and permission grids.
   - HttpOnly Cookie: Prevents client-side scripts from reading session tokens.
   - Router Guard Proxy: Next.js 16 `proxy.ts` Edge-runtime guard intercepting all UI page navigations and API endpoints to verify authentication and granular view/edit permission flags.
4. **Data Aggregations**: Complex reactive projections (outstanding loans balances, savings goals aggregated deposits/withdrawals, member spending proportions).

---

## 📁 Key File Locations

- **Models & Schemas**:
  - User: [User.ts](file:///Users/dhananjayansn/projects/expenses/models/User.ts)
  - Income: [Income.ts](file:///Users/dhananjayansn/projects/expenses/models/Income.ts)
  - Savings Goal: [SavingsGoal.ts](file:///Users/dhananjayansn/projects/expenses/models/SavingsGoal.ts)
  - Savings Transaction: [SavingsTransaction.ts](file:///Users/dhananjayansn/projects/expenses/models/SavingsTransaction.ts)
  - Peer Loan: [Loan.ts](file:///Users/dhananjayansn/projects/expenses/models/Loan.ts)
  - Loan Repayment: [LoanRepayment.ts](file:///Users/dhananjayansn/projects/expenses/models/LoanRepayment.ts)

- **Auth & Route Proxy**:
  - JWT Encryption Helpers: [auth.ts](file:///Users/dhananjayansn/projects/expenses/lib/auth.ts)
  - Edge Routing Guards: [proxy.ts](file:///Users/dhananjayansn/projects/expenses/proxy.ts)
  - Seeding Scripts: [seed.ts](file:///Users/dhananjayansn/projects/expenses/lib/seed.ts) (Seeds default admin: `admin` / `admin123`)

- **New Pages & Components**:
  - User Registry & Permission Grid: [page.tsx](file:///Users/dhananjayansn/projects/expenses/app/users/page.tsx)
  - Income Ledger: [page.tsx](file:///Users/dhananjayansn/projects/expenses/app/income/page.tsx)
  - Savings & Goals: [page.tsx](file:///Users/dhananjayansn/projects/expenses/app/savings/page.tsx)
  - Peer Loans Logbook: [page.tsx](file:///Users/dhananjayansn/projects/expenses/app/loans/page.tsx)
  - Permissions Shell: [NavigationShell.tsx](file:///Users/dhananjayansn/projects/expenses/components/NavigationShell.tsx)
  - Main Dashboard: [page.tsx](file:///Users/dhananjayansn/projects/expenses/app/page.tsx)

- **API Controllers**:
  - Session Endpoint: [route.ts](file:///Users/dhananjayansn/projects/expenses/app/api/auth/route.ts)
  - Dashboard Aggregator: [route.ts](file:///Users/dhananjayansn/projects/expenses/app/api/dashboard/route.ts)
  - Users Controller: [route.ts](file:///Users/dhananjayansn/projects/expenses/app/api/users/route.ts) & [[id]/route.ts](file:///Users/dhananjayansn/projects/expenses/app/api/users/%5Bid%5D/route.ts)

---

## 🛡️ Modular Permissions & Auth Engine

### 1. Granular Access Profiles
Each User document contains a `permissions` object defining view/edit capabilities:
```typescript
permissions: {
  dashboard: { view: boolean },
  expenses: { view: boolean, edit: boolean },
  categories: { view: boolean, edit: boolean },
  income: { view: boolean, edit: boolean },
  savings: { view: boolean, edit: boolean },
  loans: { view: boolean, edit: boolean },
  users: { view: boolean, edit: boolean }
}
```
*Note: The `admin` role bypasses all permissions checks.*

### 2. Edge-runtime Guarding
`proxy.ts` acts as the router firewall:
- Checks cookies for valid JWT session details.
- Blocks pages and redirects unauthorized users to `/unauthorized`.
- Returns API `HTTP 403 Forbidden` responses for unauthorized GET views or POST/PUT/DELETE mutations.

### 3. User Management Interface (`/users`)
Admin page offering:
- User details listing (Display Name, `@username`, Role, Activity status, Enabled Modules).
- Creating new users with custom passwords.
- Editing User details (including changing passwords, toggling active states, and altering granular permissions).
- Safeguards to prevent administrators from deactivating or downgrading their own active accounts.

---

## 📈 Financial Expansion Modules

### 1. Income Tracking (`/income`)
- Logs income sources (Salary, Freelance, Gift, Investment, etc.).
- Computes period totals and handles recurring schedules (weekly, monthly).

### 2. Savings Goals (`/savings`)
- Registers savings goals with targeted amounts and dates.
- Interactive transaction ledger for deposits and withdrawals.
- Automatically updates `currentAmount` cache using Mongo aggregation.

### 3. Peer Loans ledger (`/loans`)
- Tracks loans to/from friends and peers.
- Automatically manages loan states: `outstanding`, `partially_repaid`, or `fully_repaid` upon logging partial/full repayments.

---

## 🎨 Permissions-Aware Dashboard

We updated the main landing page (`app/page.tsx`):
1. **Dynamic Grid Cards**: Adds summary counters for **Net Savings** (Income vs Expenses), **Total Savings**, and **Outstanding Loans** only if the logged-in user possesses view permissions.
2. **Auto-Reflow System**: The cards grid adjusts column counts and spans dynamically. If a user only has "Income" view access, the page hides the Expenses summary blocks and stretches the Income blocks to look cohesive.
3. **Bottom List Real Estate**: Dynamically spans columns (`lg:col-span-4` for 3 visible lists, `lg:col-span-6` for 2 visible lists, `lg:col-span-12` for 1 list) to prevent whitespace gaps when widgets are blocked.

---

## ⚡ How to Run and Test

### 1. Launch DB & Dev Server
Verify your `.env.local` is set up properly with `MONGODB_URI` and `SESSION_SECRET` variables, then run:
```bash
npm run dev
```

### 2. Test Accounts
The database automatically seeds an admin account upon connection boot:
- **Admin Username**: `admin`
- **Password**: `admin123`

Log in and navigate to `/users` to create member accounts with customized permissions (e.g. view-only members) to test the permission guards and dynamic dashboard panels.

---

## 🔍 Validation Results
- **Build Status**: `✓ Compiled successfully` via Turbopack build engine.
- **Static Analysis**: TypeScript validation completed in 2.7s with **zero errors**.
