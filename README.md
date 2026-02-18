
# OneUs Global Services - Remote Execution Platform

An enterprise SaaS platform for location-based errand execution and representation.

## Core Architecture
- **Marketing Site**: Public storytelling and conversion.
- **Application Platform**: Private operational hub (Supabase backend).

## Tech Stack
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Framer Motion.
- **Backend**: Supabase (Postgres, Auth, Storage, RLS).

## Getting Started

1. **Supabase Setup**:
   - Create a new project on [Supabase](https://supabase.com).
   - Run the `supabase_schema.sql` file in the SQL Editor to create tables, enums, and basic RLS policies.
   - Create 3 private storage buckets: `task-documents`, `payment-proofs`, and `reports`.

2. **Environment Variables**:
   Create a `.env` file in the root:
   ```env
   VITE_SUPABASE_URL=your_project_url
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```

3. **Install Dependencies**:
   ```bash
   npm install
   ```

4. **Run Development Server**:
   ```bash
   npm run dev
   ```

## Roles & Access
- **Super Admin**: Full system control & audit logs.
- **Admin**: Invoice generation, payment confirmation.
- **Manager**: Agent assignment & monitoring.
- **Agent**: Field execution & evidence reporting.
- **Client**: Task submission & status tracking.

## Workflow Summary
Client submits request -> Admin creates Invoice -> Client uploads Proof of Payment -> Admin Confirms -> Manager Assigns Agent -> Agent Executes & Reports -> Client Receives Confirmation...
