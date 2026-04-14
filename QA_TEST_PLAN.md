# OneUs Global Services - Enterprise QA Test Plan

**Document Version:** 2.0  
**Date:** 2026-04-14  
**Prepared by:** Senior QA Engineer / Software Test Architect  
**Application:** OneUs Global Services Platform  
**Stack:** React 19 + Supabase (PostgreSQL) + Vite + TypeScript  
**Deployment:** Vercel  

---

## Table of Contents

1. [System Workflow Diagram](#1-system-workflow-diagram)
2. [Role Permissions Matrix](#2-role-permissions-matrix)
3. [End-to-End Workflow Test Scenarios](#3-end-to-end-workflow-test-scenarios)
4. [Detailed Test Cases](#4-detailed-test-cases)
   - 4.1 Authentication & Session Management
   - 4.2 Task Creation & Submission
   - 4.3 Quote & Invoice Generation
   - 4.4 Payment Flow
   - 4.5 Agent Assignment
   - 4.6 Agent Task Processing
   - 4.7 Manager Approvals
   - 4.8 Task Completion & Closure
5. [Notification Testing](#5-notification-testing)
6. [Payment Testing](#6-payment-testing)
7. [Error Handling Scenarios](#7-error-handling-scenarios)
8. [Edge Cases](#8-edge-cases)
9. [Security Testing Checklist](#9-security-testing-checklist)
10. [Database & Data Validation Tests](#10-database--data-validation-tests)
11. [Performance Testing Scenarios](#11-performance-testing-scenarios)
12. [Failure Recovery Testing](#12-failure-recovery-testing)
13. [Logging & Audit Testing](#13-logging--audit-testing)
14. [Regression Testing Checklist](#14-regression-testing-checklist)

---

## 1. System Workflow Diagram

```
CLIENT                    ADMIN/MANAGER                 AGENT
  |                            |                          |
  |  1. Create Task            |                          |
  |  (status: Submitted)       |                          |
  |--------------------------->|                          |
  |                            |                          |
  |                    2. Review Task                     |
  |                    Generate Quote                     |
  |                    (status: Invoiced)                 |
  |<---------------------------|                          |
  |                            |                          |
  |  3. Review Invoice         |                          |
  |     Upload Payment Proof   |                          |
  |     (status: Payment       |                          |
  |      Pending)              |                          |
  |--------------------------->|                          |
  |                            |                          |
  |                    4. Verify Payment                  |
  |                    (status: Paid)                     |
  |                            |                          |
  |                    5. Assign Agent                    |
  |                    (status: Assigned)                 |
  |                            |------------------------->|
  |                            |                          |
  |                            |         6. Start Task    |
  |                            |         (status: In      |
  |                            |          Progress)       |
  |                            |                          |
  |                            |         7a. Complete     |
  |                            |         (status:         |
  |                            |          Awaiting Report)|
  |                            |<-------------------------|
  |                            |                          |
  |                            |  -- OR --                |
  |                            |                          |
  |                            |         7b. Report Issue |
  |                            |<-------------------------|
  |                            |                          |
  |                    8. Review Report                   |
  |                    (status: Completed)                |
  |<---------------------------|                          |
  |                            |                          |
  |                    9. Close Task                      |
  |                    (status: Closed)                   |
  |<---------------------------|                          |

NOTIFICATIONS SENT AT EVERY TRANSITION (arrows omitted for clarity)
```

### Status Transition Map

```
Draft
  |
  v
Submitted ──> Pending Invoice ──> Invoiced ──> Payment Pending ──> Paid
                                                                     |
                                                                     v
                                        Closed <── Completed <── Awaiting Report
                                                                     ^
                                                                     |
                                                    Assigned ──> In Progress
                                                                  ^     |
                                                                  |_____|
                                                               (rework loop)
```

### Progress Percentage by Status

| Status           | Progress |
|------------------|----------|
| Submitted        | 5%       |
| Pending Invoice  | 10%      |
| Invoiced         | 15%      |
| Payment Pending  | 20%      |
| Paid             | 25%      |
| Assigned         | 30%      |
| In Progress      | 50%      |
| Awaiting Report  | 80%      |
| Completed        | 100%     |
| Closed           | 100%     |

---

## 2. Role Permissions Matrix

### Functional Permissions

| Permission                        | Client | Agent | Manager | Admin | Super Admin |
|-----------------------------------|--------|-------|---------|-------|-------------|
| Create Task                       | Yes    | No    | No      | No    | No          |
| View Own Tasks                    | Yes    | Yes*  | No      | No    | No          |
| View All Tasks                    | No     | No    | Yes     | Yes   | Yes         |
| Generate Quote/Invoice            | No     | No    | Yes     | Yes   | Yes         |
| Upload Payment Proof              | Yes    | No    | No      | No    | No          |
| Verify Payment                    | No     | No    | Yes     | Yes   | Yes         |
| Assign Agent                      | No     | No    | Yes     | Yes   | Yes         |
| Reassign Agent                    | No     | No    | Yes     | Yes   | Yes         |
| Update Task Status                | No     | Yes*  | Yes     | Yes   | Yes         |
| Upload Task Report                | No     | Yes   | No      | No    | No          |
| Approve Quotes/Expenses           | No     | No    | Yes     | No    | No          |
| Manage Users                      | No     | No    | No      | Yes   | Yes         |
| Manage Roles                      | No     | No    | No      | Yes   | Yes         |
| Manage Service Types              | No     | No    | No      | Yes   | Yes         |
| Manage Target States              | No     | No    | No      | Yes   | Yes         |
| View Audit Logs                   | No     | No    | No      | Yes   | Yes         |
| Access System Settings            | No     | No    | No      | Yes   | Yes         |
| View Reports (Admin)              | No     | No    | Yes     | Yes   | Yes         |
| View Reports (Own)                | Yes    | No    | No      | No    | No          |
| View Invoices (Own)               | Yes    | No    | No      | No    | No          |
| View Invoices (All)               | No     | No    | Yes     | Yes   | Yes         |
| View Payments (All)               | No     | No    | Yes     | Yes   | Yes         |
| Support Tickets                   | No     | No    | No      | Yes   | Yes         |
| Team Management                   | No     | No    | Yes     | No    | No          |
| View Agent/Manager Management     | No     | No    | No      | Yes   | Yes         |

*Agent can only view/update tasks assigned to them  

### Route Access Matrix

| Route                    | Client | Agent | Manager | Admin |
|--------------------------|--------|-------|---------|-------|
| /app (Dashboard)         | Yes    | Yes   | Yes     | Yes   |
| /app/tasks               | Yes    | No    | No      | No    |
| /app/invoices            | Yes    | No    | No      | No    |
| /app/reports             | Yes    | No    | No      | No    |
| /app/notifications       | Yes    | No    | No      | No    |
| /app/profile             | Yes    | No    | No      | No    |
| /app/agent-tasks         | No     | Yes   | No      | No    |
| /app/agent-notifications | No     | Yes   | No      | No    |
| /app/agent-profile       | No     | Yes   | No      | No    |
| /app/manage-tasks        | No     | No    | Yes     | Yes   |
| /app/approvals           | No     | No    | Yes     | No    |
| /app/team                | No     | No    | Yes     | No    |
| /app/assignments         | No     | No    | Yes     | No    |
| /app/invoices-admin      | No     | No    | Yes     | Yes   |
| /app/payments            | No     | No    | Yes     | Yes   |
| /app/users               | No     | No    | No      | Yes   |
| /app/roles               | No     | No    | No      | Yes   |
| /app/agents              | No     | No    | No      | Yes   |
| /app/managers            | No     | No    | No      | Yes   |
| /app/logs                | No     | No    | No      | Yes   |
| /app/notifications-admin | No     | No    | No      | Yes   |
| /app/service-types       | No     | No    | No      | Yes   |
| /app/target-states       | No     | No    | No      | Yes   |
| /app/support-tickets     | No     | No    | No      | Yes   |
| /app/settings            | No     | No    | No      | Yes   |
| /app/reports-admin       | No     | No    | Yes     | Yes   |
| /app/help                | Yes    | Yes   | Yes     | Yes   |

### Portal Login Access

| Portal Route    | Allowed Roles          |
|-----------------|------------------------|
| /login          | All roles              |
| /admin/login    | Admin, Super Admin     |
| /manager/login  | Manager only           |

---

## 3. End-to-End Workflow Test Scenarios

### E2E-001: Happy Path - Complete Task Lifecycle

**Actors:** Client, Admin, Agent  
**Goal:** Verify the entire task lifecycle from creation through closure  

| Step | Actor   | Action                                    | Expected Status     |
|------|---------|-------------------------------------------|---------------------|
| 1    | Client  | Login, navigate to My Requests             | Dashboard loads      |
| 2    | Client  | Click "+ Request New Execution"            | Task form opens      |
| 3    | Client  | Select service type, state, enter details  | Form validates       |
| 4    | Client  | Submit task                                | Status: Submitted    |
| 5    | Admin   | Login, view pending tasks                  | Task visible         |
| 6    | Admin   | Click "Create Quote" on submitted task     | Quote modal opens    |
| 7    | Admin   | Enter baseFee=50000, logistics=10000       | Total = 60000        |
| 8    | Admin   | Submit quote                               | Status: Invoiced     |
| 9    | Client  | View task, see "Review & Pay" button       | Invoice visible      |
| 10   | Client  | Click "Review & Pay", select Bank Transfer | Bank details shown   |
| 11   | Client  | Upload payment proof (image/PDF)           | File uploads         |
| 12   | Client  | Confirm upload                             | Status: Payment Pending |
| 13   | Admin   | Navigate to Payments, view proof           | Proof image visible  |
| 14   | Admin   | Click "Verify" on payment                  | Status: Paid         |
| 15   | Admin   | Click "Assign Agent" on paid task          | Agent list loads     |
| 16   | Admin   | Select agent, confirm                      | Status: Assigned     |
| 17   | Agent   | Login, see assigned task                   | Task in list         |
| 18   | Agent   | Click "Start Task"                         | Status: In Progress  |
| 19   | Agent   | Complete checklist, upload report           | Files attached       |
| 20   | Agent   | Mark task as "Awaiting Report"             | Status: Awaiting Report |
| 21   | Admin   | Review report, approve                     | Status: Completed    |
| 22   | Admin   | Close task                                 | Status: Closed       |
| 23   | Client  | View completed task, download report       | Report accessible    |

### E2E-002: Agent Reassignment Mid-Task

| Step | Actor   | Action                               | Expected Result                |
|------|---------|--------------------------------------|--------------------------------|
| 1-16 |         | Follow E2E-001 steps 1-16           | Task: Assigned to Agent A      |
| 17   | Agent A | Starts task                          | Status: In Progress            |
| 18   | Admin   | Clicks "Reassign" on task            | Agent selection modal opens    |
| 19   | Admin   | Selects Agent B, confirms            | Old assignment deleted          |
| 20   | Agent A | No longer sees task in list          | Task removed from Agent A      |
| 21   | Agent B | Sees newly assigned task             | Task visible with full details |
| 22   | Agent B | Continues processing                 | Normal workflow resumes        |

### E2E-003: Payment Rejection & Re-upload

| Step | Actor   | Action                               | Expected Result                |
|------|---------|--------------------------------------|--------------------------------|
| 1-12 |         | Follow E2E-001 steps 1-12           | Status: Payment Pending        |
| 13   | Admin   | Reviews payment proof                | Proof is unclear/wrong         |
| 14   | Admin   | Rejects payment                      | Status: Payment rejected       |
| 15   | Client  | Receives rejection notification      | Notification visible           |
| 16   | Client  | Uploads new payment proof            | New proof submitted            |
| 17   | Admin   | Verifies new proof                   | Status: Paid                   |
| 18   |         | Continue normal workflow             | Agent assignment proceeds      |

### E2E-004: Manager Approval Workflow

| Step | Actor   | Action                               | Expected Result                |
|------|---------|--------------------------------------|--------------------------------|
| 1-8  |         | Follow E2E-001 steps 1-8            | Quote generated, Invoiced      |
| 9    | Manager | Login, navigate to Approvals         | Pending approvals visible      |
| 10   | Manager | See quote approval item              | Type: Quote, Priority visible  |
| 11   | Manager | Click "Approve"                      | Status: approved               |
| 12   | Manager | Item removed from pending list       | List updated                   |

### E2E-005: Agent Reports Issue - Cannot Complete

| Step | Actor   | Action                               | Expected Result                |
|------|---------|--------------------------------------|--------------------------------|
| 1-18 |         | Follow E2E-001 steps 1-18           | Agent working: In Progress     |
| 19   | Agent   | Encounters blocker                   | Cannot proceed                 |
| 20   | Agent   | Adds note describing issue           | Note saved to task_notes       |
| 21   | Agent   | Notifies admin via status update     | Notification sent              |
| 22   | Admin   | Reviews issue, decides to reassign   | Opens reassignment modal       |
| 23   | Admin   | Assigns different agent              | New agent notified             |
| 24   | Agent B | Picks up task, completes it          | Status: Awaiting Report        |

---

## 4. Detailed Test Cases

### 4.1 Authentication & Session Management

| ID       | Module | Test Scenario                          | Preconditions              | Test Steps                                                                                 | Expected Result                                              | Priority | Severity |
|----------|--------|----------------------------------------|----------------------------|--------------------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| AUTH-001 | Auth   | Client login with valid credentials    | Client account exists      | 1. Navigate to /login  2. Enter valid email/password  3. Click Sign In                     | Redirect to /app, Client dashboard loads                     | P0       | Critical |
| AUTH-002 | Auth   | Admin login via admin portal           | Admin account exists       | 1. Navigate to /admin/login  2. Enter admin credentials  3. Click Sign In                  | Redirect to /app, Admin dashboard loads                      | P0       | Critical |
| AUTH-003 | Auth   | Manager login via manager portal       | Manager account exists     | 1. Navigate to /manager/login  2. Enter manager credentials  3. Click Sign In              | Redirect to /app, Manager dashboard loads                    | P0       | Critical |
| AUTH-004 | Auth   | Agent login with valid credentials     | Agent account exists       | 1. Navigate to /login  2. Enter agent email/password  3. Click Sign In                     | Redirect to /app, Agent dashboard loads                      | P0       | Critical |
| AUTH-005 | Auth   | Login with invalid password            | Valid email exists          | 1. Navigate to /login  2. Enter valid email, wrong password  3. Click Sign In              | Error message "Invalid login credentials", stay on /login    | P0       | Critical |
| AUTH-006 | Auth   | Login with non-existent email          | N/A                        | 1. Navigate to /login  2. Enter unknown email  3. Click Sign In                            | Error message displayed, stay on /login                      | P0       | Critical |
| AUTH-007 | Auth   | Login with empty fields                | N/A                        | 1. Navigate to /login  2. Leave fields empty  3. Click Sign In                             | "Please fill in all fields" error                            | P1       | Major    |
| AUTH-008 | Auth   | Client attempts admin portal login     | Client account exists      | 1. Navigate to /admin/login  2. Enter client credentials  3. Click Sign In                 | "This portal is restricted to administrators" error          | P0       | Critical |
| AUTH-009 | Auth   | Agent attempts manager portal login    | Agent account exists       | 1. Navigate to /manager/login  2. Enter agent credentials  3. Click Sign In                | "This portal is restricted to managers" error                | P0       | Critical |
| AUTH-010 | Auth   | Remember Me checkbox functionality     | Valid account exists        | 1. Login with "Remember me" checked  2. Close browser  3. Reopen app                      | Session persists, auto-login to /app                         | P1       | Major    |
| AUTH-011 | Auth   | Idle timeout (30 min)                  | Logged in without Remember Me | 1. Login  2. Wait 30+ minutes idle  3. Attempt navigation                              | Redirected to /login, session cleared                        | P1       | Major    |
| AUTH-012 | Auth   | Tab visibility session refresh         | Logged in                  | 1. Login  2. Switch to another tab  3. Return to app tab                                   | Session refreshed, dashboard reloads without login           | P2       | Minor    |
| AUTH-013 | Auth   | Legacy "Customer" role normalization   | User with role="Customer"  | 1. Login with Customer-role user                                                           | Role normalized to "Client", Client dashboard loads          | P1       | Major    |
| AUTH-014 | Auth   | Forgot password flow                   | Valid email exists          | 1. Click "Forgot password?"  2. Enter email  3. Submit                                     | Success message, recovery email sent via Supabase            | P1       | Major    |
| AUTH-015 | Auth   | Reset password with valid token        | Recovery email received    | 1. Click reset link in email  2. Enter new password + confirm  3. Submit                   | Password updated, redirect to /login after 3s               | P1       | Major    |
| AUTH-016 | Auth   | Reset password mismatch                | On /reset-password page    | 1. Enter password  2. Enter different confirmation  3. Submit                              | "Passwords do not match" error                               | P1       | Major    |
| AUTH-017 | Auth   | Client registration - valid            | N/A                        | 1. Navigate to /register  2. Fill all fields  3. Submit                                    | Account created, profile inserted, redirect to login         | P0       | Critical |
| AUTH-018 | Auth   | Agent registration - valid             | N/A                        | 1. Navigate to /register?role=agent  2. Fill all fields + phone + location  3. Submit      | Agent account created with role="Agent"                      | P0       | Critical |
| AUTH-019 | Auth   | Registration bot detection - honeypot  | N/A                        | 1. Fill hidden honeypot field  2. Submit                                                   | Silent fake success (bot trapped), no account created        | P2       | Minor    |
| AUTH-020 | Auth   | Registration bot detection - timing    | N/A                        | 1. Submit form within 800ms of load                                                        | Submission rejected as too fast                              | P2       | Minor    |
| AUTH-021 | Auth   | Registration rate limiting             | 3 prior submissions in 10m | 1. Attempt 4th registration within 10 minutes                                             | Rate limit hit, submission silently rejected                 | P2       | Minor    |

### 4.2 Task Creation & Submission

| ID       | Module | Test Scenario                          | Preconditions              | Test Steps                                                                                 | Expected Result                                              | Priority | Severity |
|----------|--------|----------------------------------------|----------------------------|--------------------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| TASK-001 | Task   | Create task with standard service type | Client logged in           | 1. Navigate to My Requests  2. Click "+ Request New Execution"  3. Select service type  4. Select state  5. Enter instructions  6. Submit | Task created with status "Submitted", success message | P0       | Critical |
| TASK-002 | Task   | Create task with "Others" service type | Client logged in           | 1. Select "Others" as service type  2. Enter custom service description  3. Select state  4. Submit | Task created with custom service_type value            | P0       | Critical |
| TASK-003 | Task   | Submit task without service type       | Client logged in, form open | 1. Leave service type empty  2. Fill other fields  3. Submit                              | "Please select a service type" error                         | P1       | Major    |
| TASK-004 | Task   | Submit task without location           | Client logged in, form open | 1. Select service type  2. Leave location empty  3. Submit                                | Validation error for missing location                        | P1       | Major    |
| TASK-005 | Task   | "Others" without custom description    | Client logged in           | 1. Select "Others"  2. Leave custom service field empty  3. Submit                         | "Please describe the service" error                          | P1       | Major    |
| TASK-006 | Task   | Task creation while unauthenticated    | Session expired            | 1. Open task form  2. Session expires  3. Submit task                                      | "You are not logged in" error                                | P0       | Critical |
| TASK-007 | Task   | Task appears on dashboard after create | Client logged in           | 1. Create a task  2. Return to dashboard                                                   | Task appears in "Recent Alerts", total count incremented     | P1       | Major    |
| TASK-008 | Task   | Service types loaded from database     | Active service_types exist | 1. Open task form  2. Click service type dropdown                                          | Only active service_types displayed from DB                  | P1       | Major    |
| TASK-009 | Task   | Target states loaded from database     | Active target_states exist | 1. Open task form  2. Click location/state dropdown                                        | Only active target_states displayed from DB                  | P1       | Major    |
| TASK-010 | Task   | Task status history recorded           | N/A                        | 1. Create task  2. Query task_status_history table                                         | Entry with status "Submitted" and changed_by = client_id     | P1       | Major    |
| TASK-011 | Task   | Notification sent on task creation     | N/A                        | 1. Create task  2. Check admin notifications                                               | Broadcast notification with type "task_update" created       | P1       | Major    |
| TASK-012 | Task   | Client task list filter by status      | Client has tasks in multiple statuses | 1. Navigate to My Requests  2. Click status filter pills                       | Only tasks matching selected status displayed                | P2       | Minor    |
| TASK-013 | Task   | Client task list sort newest/oldest    | Client has multiple tasks  | 1. Navigate to My Requests  2. Toggle sort order                                           | Tasks reorder by created_at ascending/descending             | P2       | Minor    |
| TASK-014 | Task   | Task form cancel/close                 | Form is open               | 1. Fill some fields  2. Click cancel/close                                                 | Form closes, no task created, no data persisted              | P2       | Minor    |

### 4.3 Quote & Invoice Generation

| ID       | Module  | Test Scenario                          | Preconditions                  | Test Steps                                                                             | Expected Result                                              | Priority | Severity |
|----------|---------|----------------------------------------|--------------------------------|----------------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| QUOT-001 | Invoice | Generate quote with valid amounts      | Admin logged in, task Submitted | 1. Find submitted task  2. Click "Create Quote"  3. Enter baseFee=50000, logistics=10000  4. Submit | Invoice created, amount=60000, task status=Invoiced  | P0       | Critical |
| QUOT-002 | Invoice | Quote total calculation                | Quote modal open               | 1. Enter baseFee=25000  2. Enter logistics=5000                                        | Total displays as 30000 (auto-calculated)                    | P1       | Major    |
| QUOT-003 | Invoice | Submit quote with zero total           | Quote modal open               | 1. Enter baseFee=0, logistics=0  2. Attempt submit                                    | Submit button disabled, total must be > 0                    | P1       | Major    |
| QUOT-004 | Invoice | Submit quote with negative values      | Quote modal open               | 1. Enter baseFee=-5000  2. Check total                                                 | Negative values rejected or total <= 0 blocks submission     | P1       | Major    |
| QUOT-005 | Invoice | Invoice record created in database     | Quote submitted                | 1. Submit valid quote  2. Query invoices table                                         | Record exists with task_id, amount, status='unpaid', issued_by | P0     | Critical |
| QUOT-006 | Invoice | Status history recorded for Invoiced   | Quote submitted                | 1. Submit quote  2. Query task_status_history                                          | Entry with status="Invoiced", changed_by=admin_id            | P1       | Major    |
| QUOT-007 | Invoice | Approval item created for manager      | Quote submitted                | 1. Submit quote  2. Check approvals table                                              | Approval item type="Quote", status="pending" created         | P1       | Major    |
| QUOT-008 | Invoice | Client notified of invoice             | Quote submitted                | 1. Submit quote  2. Check client's notifications                                       | Notification with title about invoice/quote received         | P1       | Major    |
| QUOT-009 | Invoice | Invoice line items (admin interface)   | Admin on Invoice Management    | 1. Open Create Invoice  2. Add line items (desc, qty, price)  3. Set tax rate  4. Save | Invoice created with subtotal + tax calculation              | P1       | Major    |
| QUOT-010 | Invoice | Invoice statistics accuracy            | Multiple invoices exist        | 1. Navigate to Invoice Management  2. Check summary cards                              | Total, paid, unpaid, overdue, draft counts are correct       | P2       | Minor    |
| QUOT-011 | Invoice | Duplicate quote for same task          | Task already has an invoice    | 1. Attempt to generate second quote for same task                                      | Either blocked or old invoice replaced/versioned             | P1       | Major    |

### 4.4 Payment Flow

| ID       | Module  | Test Scenario                              | Preconditions                  | Test Steps                                                                         | Expected Result                                              | Priority | Severity |
|----------|---------|-------------------------------------------|--------------------------------|------------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| PAY-001  | Payment | Select bank transfer payment method       | Client, task status=Invoiced   | 1. Click "Review & Pay"  2. Select "Bank Transfer"                                | Bank details displayed (GTBank, account number, name)        | P0       | Critical |
| PAY-002  | Payment | Card payment shows "Coming Soon"          | Payment method selection       | 1. Click "Card" option                                                             | "Coming soon" message displayed, cannot proceed              | P2       | Minor    |
| PAY-003  | Payment | Upload payment proof (image file)         | Bank transfer selected         | 1. Click upload area  2. Select JPG/PNG file < 5MB  3. Confirm                     | File uploaded to storage, preview shown                      | P0       | Critical |
| PAY-004  | Payment | Upload payment proof (PDF file)           | Bank transfer selected         | 1. Click upload area  2. Select PDF file < 5MB  3. Confirm                         | PDF uploaded to storage, file name shown                     | P0       | Critical |
| PAY-005  | Payment | Drag and drop file upload                 | Upload step active             | 1. Drag file from desktop  2. Drop onto upload area                                | File accepted and uploaded                                   | P2       | Minor    |
| PAY-006  | Payment | File size exceeds 5MB                     | Upload step active             | 1. Select file > 5MB                                                               | Error message about file size limit                          | P1       | Major    |
| PAY-007  | Payment | Payment record created                    | Proof uploaded successfully    | 1. Complete upload  2. Query payments table                                        | Record: status='pending', proof_url set, invoice_id linked   | P0       | Critical |
| PAY-008  | Payment | Task status updated to Payment Pending    | Proof uploaded                 | 1. Complete upload  2. Check task status                                           | Status changed to "Payment Pending"                          | P0       | Critical |
| PAY-009  | Payment | Admin verifies payment                    | Admin, payment status=pending  | 1. Navigate to Payments  2. View proof image  3. Click "Verify"                   | Payment status='verified', task status='Paid'                | P0       | Critical |
| PAY-010  | Payment | Admin rejects payment                     | Admin, payment status=pending  | 1. Navigate to Payments  2. View proof image  3. Click "Reject"                   | Payment status='rejected', client notified                   | P1       | Major    |
| PAY-011  | Payment | Payment proof image loading - public URL  | Payment with public proof_url  | 1. Admin opens payment  2. Image loads                                             | Image displayed from public URL                              | P1       | Major    |
| PAY-012  | Payment | Payment proof image loading - signed URL  | Payment with private proof_url | 1. Public URL fails  2. Fallback to signed URL                                    | Image displayed via signed URL (1hr expiry)                  | P1       | Major    |
| PAY-013  | Payment | Dummy reference handling                  | Upload failed during payment   | 1. Upload fails  2. Fallback reference "proof-uploaded-{timestamp}" created        | Payment still recorded, admin sees fallback text             | P2       | Minor    |
| PAY-014  | Payment | Payment date range filter                 | Admin on Payments page         | 1. Set start date  2. Set end date  3. Observe filtered results                   | Only payments within date range shown                        | P2       | Minor    |
| PAY-015  | Payment | Clear date filter                         | Date filter applied            | 1. Click "Clear Dates"                                                             | Date filters reset, all payments shown                       | P2       | Minor    |
| PAY-016  | Payment | Processing step display                   | Proof uploaded                 | 1. Complete upload  2. Observe processing step                                     | "Verification pending" message with check icon               | P2       | Minor    |
| PAY-017  | Payment | Success step display                      | Payment verified               | 1. Admin verifies  2. Client views task                                            | Success message, task progress updated                       | P2       | Minor    |
| PAY-018  | Payment | Approval item for payment verification    | Proof uploaded                 | 1. Upload proof  2. Check approvals                                                | Approval item created for manager to review                  | P1       | Major    |

### 4.5 Agent Assignment

| ID       | Module     | Test Scenario                            | Preconditions                   | Test Steps                                                                          | Expected Result                                              | Priority | Severity |
|----------|------------|------------------------------------------|---------------------------------|-------------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| ASGN-001 | Assignment | Assign agent to paid task                | Admin, task status=Paid         | 1. Click "Assign Agent"  2. Select agent from list  3. Confirm                      | Task status=Assigned, task_assignments record created        | P0       | Critical |
| ASGN-002 | Assignment | Agent list shows all agents              | Active agents exist             | 1. Open agent assignment modal                                                      | All users with role=Agent displayed                          | P0       | Critical |
| ASGN-003 | Assignment | Agent availability and task count        | Agents have existing tasks      | 1. Open assignment modal  2. Check agent details                                    | Each agent shows active task count and location              | P1       | Major    |
| ASGN-004 | Assignment | Search agents by name                    | Multiple agents exist           | 1. Open modal  2. Type agent name in search                                         | Filtered to matching agents                                  | P2       | Minor    |
| ASGN-005 | Assignment | Search agents by location                | Agents in different locations   | 1. Open modal  2. Type location in search                                           | Filtered to agents in that location                          | P2       | Minor    |
| ASGN-006 | Assignment | Block assignment without payment         | Task not yet paid               | 1. Attempt to assign agent before payment verified                                  | "Cannot assign agent - payment has not been verified yet"    | P0       | Critical |
| ASGN-007 | Assignment | Reassign agent (replace existing)        | Task already assigned           | 1. Click "Reassign"  2. Select different agent  3. Confirm                          | Old assignment deleted, new assignment created               | P0       | Critical |
| ASGN-008 | Assignment | Old agent loses task on reassignment     | Task reassigned from Agent A    | 1. Reassign to Agent B  2. Login as Agent A  3. Check task list                     | Task no longer visible for Agent A                           | P1       | Major    |
| ASGN-009 | Assignment | New agent sees task on reassignment      | Task reassigned to Agent B      | 1. Login as Agent B  2. Check task list                                             | Task visible with full details for Agent B                   | P1       | Major    |
| ASGN-010 | Assignment | Client notified of agent assignment      | Agent assigned                  | 1. Assign agent  2. Check client notifications                                      | Client receives notification about assignment                | P1       | Major    |
| ASGN-011 | Assignment | Agent notified of new assignment         | Agent assigned                  | 1. Assign agent  2. Check agent notifications                                       | Agent receives notification with task details                | P1       | Major    |
| ASGN-012 | Assignment | Manager notified of assignment           | Agent assigned                  | 1. Assign agent  2. Check manager notifications                                     | Manager receives broadcast notification                      | P1       | Major    |
| ASGN-013 | Assignment | Status history records assignment        | Agent assigned                  | 1. Assign agent  2. Query task_status_history                                       | Entry with status="Assigned" recorded                        | P1       | Major    |

### 4.6 Agent Task Processing

| ID       | Module | Test Scenario                            | Preconditions                    | Test Steps                                                                          | Expected Result                                              | Priority | Severity |
|----------|--------|------------------------------------------|----------------------------------|-------------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| AGNT-001 | Agent  | View assigned tasks list                 | Agent logged in, tasks assigned  | 1. Navigate to My Tasks                                                             | All tasks assigned to agent displayed with status badges     | P0       | Critical |
| AGNT-002 | Agent  | Start assigned task                      | Agent, task status=Assigned      | 1. Click task  2. Click "Start Task"                                                | Task status changes to "In Progress"                         | P0       | Critical |
| AGNT-003 | Agent  | View task detail with checklist          | Agent, task with instructions    | 1. Open task detail                                                                 | Checklist auto-generated from instructions (split by newline)| P1       | Major    |
| AGNT-004 | Agent  | Complete all checklist items             | Agent on task detail             | 1. Check each checklist item                                                        | All items marked, enables report submission                  | P1       | Major    |
| AGNT-005 | Agent  | Add note to task                         | Agent on task detail             | 1. Type note in text field  2. Submit                                               | Note saved to task_notes table, visible in notes list        | P1       | Major    |
| AGNT-006 | Agent  | Upload task report files                 | Agent, task In Progress          | 1. Upload report files (images, documents)                                          | Files uploaded to storage, URLs stored                       | P0       | Critical |
| AGNT-007 | Agent  | Mark task as Awaiting Report             | Agent, task In Progress          | 1. Complete checklist  2. Upload report  3. Submit                                  | Task status changes to "Awaiting Report"                     | P0       | Critical |
| AGNT-008 | Agent  | Client notified of task progress         | Agent updates task               | 1. Agent changes status  2. Check client notifications                              | Client notification with task update created                 | P1       | Major    |
| AGNT-009 | Agent  | Manager notified of task progress        | Agent updates task               | 1. Agent changes status  2. Check manager notifications                             | Manager broadcast notification created                       | P1       | Major    |
| AGNT-010 | Agent  | Admin notified of task progress          | Agent updates task               | 1. Agent changes status  2. Check admin notifications                               | Admin broadcast notification created                         | P1       | Major    |
| AGNT-011 | Agent  | Filter tasks by status                   | Agent has tasks in multiple statuses | 1. Click status filter pills on task list                                      | Tasks filtered to matching status                            | P2       | Minor    |
| AGNT-012 | Agent  | Search tasks                             | Agent has multiple tasks         | 1. Type search query in search field                                                | Tasks filtered by search term                                | P2       | Minor    |
| AGNT-013 | Agent  | Task progress bar accuracy               | Agent viewing task detail        | 1. Observe progress bar for each status                                             | Progress matches: Assigned=30%, In Progress=50%, etc.        | P2       | Minor    |
| AGNT-014 | Agent  | Rework loop: Awaiting Report -> In Progress | Task at Awaiting Report      | 1. Admin requests rework  2. Agent sees task back as In Progress                    | Status reverts, agent can continue work                      | P1       | Major    |

### 4.7 Manager Approvals

| ID       | Module   | Test Scenario                           | Preconditions                    | Test Steps                                                                          | Expected Result                                              | Priority | Severity |
|----------|----------|-----------------------------------------|----------------------------------|-------------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| MGRA-001 | Approval | View pending approvals                  | Manager, pending approvals exist | 1. Login  2. Navigate to Approvals                                                  | All pending approvals listed with type, priority, timestamp  | P0       | Critical |
| MGRA-002 | Approval | Approve individual quote                | Pending quote approval           | 1. Find quote approval  2. Click "Approve"                                         | Approval status=approved, removed from pending list          | P0       | Critical |
| MGRA-003 | Approval | Bulk select and approve                 | Multiple pending approvals       | 1. Check multiple items  2. Click "Approve Selected"                               | All selected items approved simultaneously                   | P1       | Major    |
| MGRA-004 | Approval | Filter approvals by type                | Mixed approval types             | 1. Select filter: "Quote" / "Expense" / "Onboarding"                               | Only approvals of selected type shown                        | P2       | Minor    |
| MGRA-005 | Approval | Filter approvals by priority            | Mixed priorities                 | 1. Select filter: "High" / "Normal"                                                | Only approvals of selected priority shown                    | P2       | Minor    |
| MGRA-006 | Approval | Search approvals                        | Multiple approvals               | 1. Type search term                                                                 | Approvals filtered by search across title/description        | P2       | Minor    |
| MGRA-007 | Approval | Manager dashboard pending count         | Pending approvals exist          | 1. View Manager dashboard                                                           | Pending approvals count matches actual pending items         | P1       | Major    |
| MGRA-008 | Approval | Manager dashboard efficiency metric     | Tasks exist                      | 1. View dashboard  2. Check "Team Efficiency" card                                  | Percentage = completed/total tasks, accurately calculated    | P2       | Minor    |

### 4.8 Task Completion & Closure

| ID       | Module | Test Scenario                            | Preconditions                      | Test Steps                                                                        | Expected Result                                              | Priority | Severity |
|----------|--------|------------------------------------------|------------------------------------|-----------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| COMP-001 | Task   | Admin reviews and completes task         | Task status=Awaiting Report        | 1. Admin views report  2. Approves  3. Marks as Completed                         | Task status=Completed, client notified                       | P0       | Critical |
| COMP-002 | Task   | Admin closes completed task              | Task status=Completed              | 1. Admin selects task  2. Changes status to Closed                                | Task status=Closed, no further actions allowed               | P1       | Major    |
| COMP-003 | Task   | Client views completed task report       | Task Completed, report exists      | 1. Client navigates to My Requests  2. Clicks "View Report" on completed task     | Report content and attached files visible                    | P1       | Major    |
| COMP-004 | Task   | Status history shows full lifecycle      | Task has been through all statuses | 1. Open task detail  2. View status history timeline                              | All transitions shown with timestamp, changed_by user        | P1       | Major    |
| COMP-005 | Task   | Closed task is read-only                 | Task status=Closed                 | 1. Admin opens closed task                                                        | Only "View" button shown, no edit/status change actions      | P1       | Major    |
| COMP-006 | Task   | Dashboard stats update after completion  | Task just completed                | 1. Complete task  2. Refresh dashboard                                            | Completed count incremented on all relevant dashboards       | P2       | Minor    |

---

## 5. Notification Testing

| ID       | Module       | Test Scenario                              | Preconditions              | Test Steps                                                                       | Expected Result                                              | Priority | Severity |
|----------|--------------|--------------------------------------------|----------------------------|----------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| NOTF-001 | Notification | Notification on task submission            | Client creates task         | 1. Submit task  2. Login as Admin  3. Check notifications                       | Broadcast notification: "New task submitted" visible         | P0       | Critical |
| NOTF-002 | Notification | Notification on invoice creation           | Admin creates invoice       | 1. Generate quote  2. Login as Client  3. Check notifications                   | Client notification: "Invoice generated" with task link      | P0       | Critical |
| NOTF-003 | Notification | Notification on payment proof upload       | Client uploads proof        | 1. Upload proof  2. Login as Admin  3. Check notifications                      | Broadcast: "Payment proof submitted" for Admin/Manager       | P0       | Critical |
| NOTF-004 | Notification | Notification on payment verification       | Admin verifies payment      | 1. Verify payment  2. Check client notifications                                | Client notification: "Payment confirmed"                     | P1       | Major    |
| NOTF-005 | Notification | Notification on agent assignment           | Admin assigns agent         | 1. Assign agent  2. Check client, agent, manager notifications                  | All three parties receive appropriate notifications          | P0       | Critical |
| NOTF-006 | Notification | Notification on task status update by agent | Agent updates task status  | 1. Agent changes status  2. Check client + admin + manager notifications        | All parties notified of status change                        | P1       | Major    |
| NOTF-007 | Notification | Bell icon unread count accuracy            | Multiple unread notifs     | 1. Login  2. Observe bell icon badge count                                       | Count matches actual unread notifications in DB              | P1       | Major    |
| NOTF-008 | Notification | Notification dropdown opens on click       | Notifications exist         | 1. Click bell icon  2. Observe dropdown                                         | Dropdown opens showing recent notifications                  | P1       | Major    |
| NOTF-009 | Notification | Client sees only own notifications         | Multiple clients with notifs| 1. Login as Client A  2. Check notifications                                    | Only Client A's notifications shown, not Client B's          | P0       | Critical |
| NOTF-010 | Notification | Agent sees broadcasts + personal notifs    | Agent with both types      | 1. Login as Agent  2. Check notifications                                        | Both broadcast (target_role=Agent/null) and personal shown   | P1       | Major    |
| NOTF-011 | Notification | Admin sees role-filtered broadcasts        | Broadcasts with various targets | 1. Login as Admin  2. Check notifications                                   | Only broadcasts where target_role=Admin or null shown        | P1       | Major    |
| NOTF-012 | Notification | Notification real-time polling (30s)       | Logged in, new notif created| 1. Stay on dashboard  2. External process creates notification  3. Wait 30s     | New notification appears without page refresh                | P2       | Minor    |
| NOTF-013 | Notification | Notification page (full list)              | Client with many notifs    | 1. Navigate to Notifications page                                                | Full list of all notifications displayed (not just 10)       | P2       | Minor    |
| NOTF-014 | Notification | Mark notification as read                  | Unread notification exists  | 1. Open notification  2. Verify is_read flag updated                            | is_read=true in DB, badge count decremented                  | P2       | Minor    |
| NOTF-015 | Notification | Empty notification state                   | New user, no notifications  | 1. Login as new user  2. Check notifications                                    | "No notifications yet" message displayed                     | P2       | Minor    |
| NOTF-016 | Notification | Critical notification highlighting         | is_critical=true notif     | 1. Create critical notification  2. Check display                                | Critical notification visually distinguished                 | P2       | Minor    |

---

## 6. Payment Testing

| ID       | Module  | Test Scenario                            | Preconditions                 | Test Steps                                                                        | Expected Result                                              | Priority | Severity |
|----------|---------|------------------------------------------|-------------------------------|-----------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| PAYX-001 | Payment | Bank transfer details accuracy           | Payment modal open            | 1. Select bank transfer  2. Verify details                                        | GTBank, "OneUs Global Services", Account: 0123456789         | P0       | Critical |
| PAYX-002 | Payment | Copy account number                      | Bank details displayed        | 1. Click copy button next to account number                                       | Account number copied to clipboard, "Copied!" feedback       | P2       | Minor    |
| PAYX-003 | Payment | Payment proof upload to Supabase storage | Upload step                   | 1. Upload file  2. Check storage bucket                                           | File in "payment-proofs/{task_id}/{timestamp}.{ext}"         | P0       | Critical |
| PAYX-004 | Payment | Multiple payment proofs for same task    | First payment rejected        | 1. Upload proof 1 (rejected)  2. Upload proof 2                                  | New payment record created, old one remains as rejected      | P1       | Major    |
| PAYX-005 | Payment | Payment verification updates invoice     | Admin verifies payment        | 1. Verify payment  2. Check invoice status                                        | Invoice status changes to 'paid'                             | P0       | Critical |
| PAYX-006 | Payment | Admin revenue calculation                | Verified payments exist       | 1. Login as Admin  2. Check dashboard "Total Revenue"                             | Sum of all verified payment amounts displayed correctly      | P1       | Major    |
| PAYX-007 | Payment | Payment amount matches invoice           | Payment verified              | 1. Compare payment record with linked invoice                                     | Payment amount equals invoice amount                         | P1       | Major    |
| PAYX-008 | Payment | Concurrent payment verification          | Two admins viewing same payment | 1. Admin A clicks Verify  2. Admin B clicks Verify simultaneously              | Only one verification succeeds, no duplicate records         | P1       | Major    |
| PAYX-009 | Payment | Payment proof signed URL expiry          | Payment with old proof URL    | 1. Wait > 1 hour  2. Load payment proof                                          | Signed URL regenerated or fallback message shown             | P2       | Minor    |
| PAYX-010 | Payment | Zero-amount invoice payment              | Invoice with amount=0         | 1. Attempt payment flow for zero-amount invoice                                   | Edge case handled: either auto-paid or blocked               | P2       | Minor    |

---

## 7. Error Handling Scenarios

| ID       | Module | Test Scenario                              | Preconditions              | Test Steps                                                                          | Expected Result                                              | Priority | Severity |
|----------|--------|--------------------------------------------|----------------------------|-------------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| ERR-001  | Task   | Network failure during task submission     | Client submitting task      | 1. Fill task form  2. Disconnect network  3. Click submit                           | Error message: "Failed to submit task: [error]"              | P0       | Critical |
| ERR-002  | Invoice| Network failure during quote generation    | Admin generating quote      | 1. Fill quote form  2. Disconnect network  3. Submit                                | Error message displayed, task status unchanged               | P0       | Critical |
| ERR-003  | Payment| Network failure during proof upload        | Client uploading proof      | 1. Select file  2. Disconnect network  3. Upload                                   | Fallback reference created ("proof-uploaded-{ts}"), payment still recorded | P0 | Critical |
| ERR-004  | Auth   | Supabase auth service unavailable          | N/A                         | 1. Attempt login while Supabase is down                                             | User-friendly error message, not raw error                   | P1       | Major    |
| ERR-005  | Storage| Storage bucket does not exist              | First payment upload        | 1. Upload proof to non-existent bucket                                              | Bucket auto-created or clear error message                   | P1       | Major    |
| ERR-006  | Task   | Partial failure: invoice created but status update fails | Admin generating quote | 1. Invoice inserts OK  2. Task update fails                                   | Warning logged, invoice exists, admin can manually fix       | P1       | Major    |
| ERR-007  | Auth   | Invalid role in database                   | User profile has bad role   | 1. Login with user whose role is not in UserRole enum                               | Session cleared, redirected to /login                        | P1       | Major    |
| ERR-008  | Agent  | Agent task query returns null joins        | Task assignment data inconsistent | 1. Agent loads tasks  2. Some assignments have null task references            | Null results filtered out, no crash                          | P1       | Major    |
| ERR-009  | Payment| Signed URL generation failure              | Storage permissions issue   | 1. Admin tries to view proof  2. Signed URL call fails                              | Fallback to public URL or error message, no blank image      | P2       | Minor    |
| ERR-010  | UI     | "Something went wrong" error boundary      | JS error in component       | 1. Trigger a component error  2. Observe UI                                        | Error boundary catches, message displayed, no white screen   | P1       | Major    |
| ERR-011  | Task   | Database constraint violation              | Duplicate task insert race   | 1. Submit same task twice rapidly                                                   | Only one task created, second attempt shows error or ignored | P1       | Major    |

---

## 8. Edge Cases

| ID       | Module | Test Scenario                              | Preconditions              | Test Steps                                                                          | Expected Result                                              | Priority | Severity |
|----------|--------|--------------------------------------------|----------------------------|-------------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| EDGE-001 | Task   | Duplicate task submission (double-click)   | Client on task form         | 1. Fill form  2. Click submit rapidly twice                                        | Only one task created, button disabled during submission     | P1       | Major    |
| EDGE-002 | Task   | Task with very long instructions           | Client on task form         | 1. Enter 10,000+ character instructions  2. Submit                                  | Task created, instructions stored fully, UI handles overflow | P2       | Minor    |
| EDGE-003 | Task   | Special characters in task fields          | Client on task form         | 1. Enter HTML tags, SQL, script tags in instructions  2. Submit                     | Content sanitized/escaped, no XSS or injection               | P0       | Critical |
| EDGE-004 | Invoice| Very large invoice amount                  | Admin creating quote        | 1. Enter baseFee=999999999999  2. Submit                                            | Amount stored correctly in decimal(12,2), or rejected if overflow | P2   | Minor    |
| EDGE-005 | Invoice| Invoice with decimal precision             | Admin creating quote        | 1. Enter baseFee=12345.67  2. Submit                                                | Amount stored as 12345.67 exactly, no rounding errors        | P1       | Major    |
| EDGE-006 | Payment| Upload corrupt/empty file as proof         | Client uploading            | 1. Upload 0-byte file or corrupt image  2. Submit                                   | Error message or graceful handling, no system crash          | P2       | Minor    |
| EDGE-007 | Agent  | Agent with 0 assigned tasks                | Agent logged in             | 1. View dashboard  2. Check task list                                               | "No tasks assigned" empty state, charts show empty data      | P2       | Minor    |
| EDGE-008 | Agent  | Agent assigned to 50+ tasks simultaneously | Agent with many tasks       | 1. Login  2. View task list                                                         | All tasks load, pagination/scroll works, no performance issue| P2       | Minor    |
| EDGE-009 | Task   | Client views task being updated by admin   | Task status being changed   | 1. Client views task  2. Admin changes status simultaneously                        | Client sees stale data until refresh, no crash               | P1       | Major    |
| EDGE-010 | Auth   | Multiple tabs with same session            | User logged in              | 1. Open app in 3 tabs  2. Logout in tab 1  3. Navigate in tab 2                    | Tab 2 detects session loss, redirects to login               | P1       | Major    |
| EDGE-011 | Auth   | Browser back button after logout           | User was logged in          | 1. Login  2. Navigate to dashboard  3. Logout  4. Press browser back               | Stays on /login or redirects back, no cached dashboard shown | P1       | Major    |
| EDGE-012 | Task   | Task created with disabled service type    | Service type deactivated    | 1. Admin deactivates service type  2. Client opens task form                        | Deactivated service type not shown in dropdown               | P1       | Major    |
| EDGE-013 | Task   | Task created with disabled target state    | Target state deactivated    | 1. Admin deactivates state  2. Client opens task form                               | Deactivated state not shown in location dropdown             | P1       | Major    |
| EDGE-014 | Assign | Assign agent who was just deactivated      | Agent exists, gets deactivated | 1. Admin opens assign modal  2. Agent deactivated in another session  3. Assign  | Assignment fails or agent not shown in list                  | P1       | Major    |
| EDGE-015 | Task   | Client deletes account with active tasks   | Client has tasks in progress | 1. Client account deactivated  2. Check task handling                              | Tasks remain, admin can still manage, FK constraint handled  | P2       | Minor    |
| EDGE-016 | Notif  | 1000+ notifications for single user       | User with heavy activity    | 1. Login  2. Open notification dropdown                                             | Only recent 10 shown in dropdown, full list on page, no lag | P2       | Minor    |
| EDGE-017 | Payment| Re-upload proof for verified payment       | Payment already verified    | 1. Client attempts new upload on paid task                                          | Upload blocked or no "Upload" button shown for Paid status  | P1       | Major    |
| EDGE-018 | Task   | Admin updates closed task                  | Task status=Closed          | 1. Admin tries to change status of closed task                                      | No status change actions available, task is read-only        | P1       | Major    |

---

## 9. Security Testing Checklist

| ID       | Category        | Test Scenario                              | Test Steps                                                                   | Expected Result                                              | Priority | Severity |
|----------|-----------------|--------------------------------------------|------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| SEC-001  | Authentication  | Brute force login protection               | 1. Attempt 10+ failed logins rapidly                                         | Account locked or rate limited by Supabase                   | P0       | Critical |
| SEC-002  | Authentication  | Session token tampering                    | 1. Modify localStorage "oneus_auth" token  2. Refresh page                   | Invalid session detected, redirect to /login                 | P0       | Critical |
| SEC-003  | Authentication  | Expired session handling                   | 1. Use expired Supabase JWT  2. Make API call                               | 401 returned, session cleared, redirect to login             | P0       | Critical |
| SEC-004  | Authorization   | Client accesses admin routes directly      | 1. Login as Client  2. Navigate to /app/manage-tasks via URL bar             | Access denied or redirected to client dashboard              | P0       | Critical |
| SEC-005  | Authorization   | Agent accesses manager routes              | 1. Login as Agent  2. Navigate to /app/approvals via URL bar                 | Access denied or empty/unauthorized view                     | P0       | Critical |
| SEC-006  | Authorization   | RLS policy: Client reads other clients     | 1. Login as Client A  2. Attempt to query Client B's tasks via Supabase     | RLS blocks access, only own tasks returned                   | P0       | Critical |
| SEC-007  | Authorization   | Agent views unassigned tasks               | 1. Login as Agent  2. Query all tasks                                        | Only assigned tasks returned, not all tasks                  | P0       | Critical |
| SEC-008  | Injection       | XSS in task instructions                   | 1. Enter `<script>alert('xss')</script>` in instructions  2. View task      | Script not executed, content escaped in display              | P0       | Critical |
| SEC-009  | Injection       | XSS in notification title                  | 1. Create notification with script tags  2. View in bell dropdown           | Script not executed, rendered as text                        | P0       | Critical |
| SEC-010  | Injection       | SQL injection in search fields             | 1. Enter `'; DROP TABLE tasks; --` in search  2. Submit                     | Query parameterized, no SQL execution                        | P0       | Critical |
| SEC-011  | Data Exposure   | Service role key not in client bundle      | 1. View page source  2. Search for service_role key                          | Service role key NOT exposed in client-side JavaScript       | P0       | Critical |
| SEC-012  | Data Exposure   | Environment variables in source            | 1. Check Vite build output  2. Search for VITE_ prefixed env vars          | Only VITE_ prefixed vars exposed (by design), no secrets     | P1       | Major    |
| SEC-013  | File Upload     | Upload executable file as payment proof    | 1. Rename .exe to .jpg  2. Upload as proof                                  | File type validated server-side, executable rejected         | P0       | Critical |
| SEC-014  | File Upload     | Path traversal in file name                | 1. Upload file named "../../etc/passwd.jpg"                                 | Filename sanitized, stored safely in task_id subdirectory    | P0       | Critical |
| SEC-015  | CORS            | Cross-origin request to Supabase           | 1. Make request from unauthorized origin                                     | CORS policy blocks unauthorized origins                      | P1       | Major    |
| SEC-016  | Data Exposure   | Admin service client used appropriately    | 1. Audit all supabaseAdmin calls in client code                              | Service role only for admin operations, not exposed to users | P0       | Critical |
| SEC-017  | Session         | Logout clears all session data             | 1. Login  2. Logout  3. Check localStorage                                  | "oneus_auth" cleared, no residual tokens                     | P1       | Major    |
| SEC-018  | Registration    | Honeypot field hidden from real users      | 1. Load register page  2. Inspect honeypot field                             | Field is display:none, invisible to humans                   | P2       | Minor    |
| SEC-019  | Authorization   | Admin portal rejects non-admin roles       | 1. Navigate to /admin/login  2. Login with Client credentials               | "This portal is restricted to administrators" message        | P0       | Critical |
| SEC-020  | Authorization   | Manager portal rejects non-manager roles   | 1. Navigate to /manager/login  2. Login with Agent credentials              | "This portal is restricted to managers" message              | P0       | Critical |

---

## 10. Database & Data Validation Tests

| ID       | Category   | Test Scenario                              | Test Steps                                                                   | Expected Result                                              | Priority | Severity |
|----------|------------|--------------------------------------------|------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| DB-001   | Constraint | Task NOT NULL constraints enforced         | 1. Attempt INSERT with null client_id  2. Attempt null service_type          | Database rejects with NOT NULL violation                     | P0       | Critical |
| DB-002   | Constraint | Invoice amount decimal precision           | 1. Insert invoice with amount=12345.678  2. Query amount                    | Stored as 12345.68 (decimal 12,2 rounding)                   | P1       | Major    |
| DB-003   | Constraint | Foreign key: task.client_id references profiles | 1. Insert task with non-existent client_id                              | FK constraint violation error                                | P0       | Critical |
| DB-004   | Constraint | Foreign key: invoice.task_id references tasks | 1. Delete task with existing invoice                                      | CASCADE or RESTRICT prevents orphan records                  | P0       | Critical |
| DB-005   | Constraint | Unique service_type names                  | 1. Insert duplicate service_type name  2. Check constraint                  | UNIQUE violation, duplicate rejected                         | P1       | Major    |
| DB-006   | Constraint | Unique target_state names                  | 1. Insert duplicate target_state name  2. Check constraint                  | UNIQUE violation, duplicate rejected                         | P1       | Major    |
| DB-007   | Enum       | Task status only accepts valid values      | 1. Attempt to set task.status='InvalidStatus'                               | Enum constraint violation                                    | P0       | Critical |
| DB-008   | Integrity  | Task status history matches current status | 1. Query task  2. Query latest task_status_history for same task            | Most recent history entry matches task.status                | P1       | Major    |
| DB-009   | Integrity  | Invoice total = baseFee + logistics        | 1. Query invoices  2. Verify amount calculation                              | Every invoice.amount = correct sum of components             | P1       | Major    |
| DB-010   | Integrity  | Payment.invoice_id links to valid invoice  | 1. Query payments  2. JOIN to invoices                                       | Every payment links to an existing invoice                   | P0       | Critical |
| DB-011   | Integrity  | task_assignments has valid agent_id        | 1. Query task_assignments  2. JOIN to profiles                              | Every agent_id references an active Agent-role user          | P1       | Major    |
| DB-012   | RLS        | Client can only read own tasks             | 1. Query tasks as Client A  2. Verify no Client B tasks returned            | RLS policy filters to client_id = auth.uid()                 | P0       | Critical |
| DB-013   | RLS        | Agent can only read assigned tasks         | 1. Query task_assignments as Agent A  2. Verify only own assignments        | RLS filters to agent_id = auth.uid()                         | P0       | Critical |
| DB-014   | Timestamp  | created_at defaults to now()               | 1. Insert record without created_at  2. Query created_at                    | Timestamp within seconds of insertion time                   | P2       | Minor    |
| DB-015   | Cascade    | Profile deletion handling                  | 1. Delete profile  2. Check related tasks, invoices, payments               | FK constraints prevent orphaning or cascade deletes cleanly  | P1       | Major    |

---

## 11. Performance Testing Scenarios

| ID       | Category    | Test Scenario                              | Test Steps                                                                   | Expected Result                                              | Priority | Severity |
|----------|-------------|--------------------------------------------|------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| PERF-001 | Page Load   | Dashboard loads within 3 seconds           | 1. Login  2. Measure time to dashboard interactive                           | Dashboard fully interactive within 3 seconds                 | P1       | Major    |
| PERF-002 | Page Load   | Task list with 100+ tasks                  | 1. Client with 100 tasks  2. Navigate to My Requests  3. Measure load time  | Page renders within 5 seconds, pagination works              | P1       | Major    |
| PERF-003 | Page Load   | Admin task management with 500+ tasks      | 1. Admin with 500 tasks  2. Navigate to Task Management  3. Measure         | Tasks load with filtering, no browser freeze                 | P1       | Major    |
| PERF-004 | API         | Concurrent task submissions (10 clients)   | 1. Simulate 10 clients submitting tasks simultaneously                      | All tasks created, no data corruption, < 5s per response     | P2       | Minor    |
| PERF-005 | File Upload | Upload 5MB payment proof                   | 1. Upload 5MB image  2. Measure upload time                                 | Upload completes within 10 seconds on standard connection    | P2       | Minor    |
| PERF-006 | Query       | Notification query performance             | 1. User with 500+ notifications  2. Open dropdown  3. Measure               | Dropdown loads within 2 seconds, only fetches recent 10      | P2       | Minor    |
| PERF-007 | Query       | Audit log query with date range            | 1. Admin  2. Query audit logs for 30 day range  3. Measure                  | Results returned within 3 seconds                            | P2       | Minor    |
| PERF-008 | Render      | Chart rendering with large datasets        | 1. Dashboard with 12 months data  2. Measure chart render time              | Charts render within 2 seconds, no layout shifts             | P2       | Minor    |
| PERF-009 | Memory      | Long session memory usage                  | 1. Login  2. Navigate across all pages for 30 minutes  3. Monitor memory    | No memory leak, usage stable after initial load              | P2       | Minor    |
| PERF-010 | Polling     | Notification polling overhead              | 1. Login  2. Monitor network tab for 5 minutes  3. Count notification polls | Polls every 30s, each request < 100ms, minimal bandwidth    | P3       | Low      |

---

## 12. Failure Recovery Testing

| ID       | Category    | Test Scenario                              | Preconditions              | Test Steps                                                                          | Expected Result                                              | Priority | Severity |
|----------|-------------|--------------------------------------------|--------------------------|-------------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| FAIL-001 | Network     | Network interruption during task creation  | Client filling form       | 1. Fill form  2. Disconnect WiFi  3. Submit  4. Reconnect WiFi  5. Retry           | Error shown on disconnect, retry succeeds after reconnect    | P0       | Critical |
| FAIL-002 | Network     | Network interruption during payment upload | Client uploading proof    | 1. Start upload  2. Disconnect mid-upload  3. Reconnect                             | Upload fails gracefully, fallback ref created, can retry     | P0       | Critical |
| FAIL-003 | Session     | Session expires during form fill           | Client filling long form  | 1. Start task form  2. Wait 30min  3. Submit                                       | "You are not logged in" error, data not lost if possible     | P1       | Major    |
| FAIL-004 | Database    | Supabase temporary outage                  | User actively working     | 1. Supabase goes down  2. User attempts action  3. Supabase recovers               | Error message during outage, normal operation on recovery    | P1       | Major    |
| FAIL-005 | Storage     | Storage upload timeout                     | Large file upload          | 1. Upload 4.9MB file on slow connection  2. Upload times out                       | Timeout error shown, user can retry                          | P1       | Major    |
| FAIL-006 | Concurrent  | Two admins update same task simultaneously | Two admin sessions open   | 1. Admin A opens task  2. Admin B opens same task  3. Both submit status change    | Last write wins or conflict detected, no data corruption     | P1       | Major    |
| FAIL-007 | Concurrent  | Admin assigns agent while task being paid  | Payment and assign race   | 1. Client uploads proof  2. Admin tries to assign before verification              | Assignment blocked: "payment has not been verified yet"      | P1       | Major    |
| FAIL-008 | Browser     | Page refresh during workflow               | User mid-workflow         | 1. Open task detail modal  2. Press F5/refresh                                      | Page reloads, user can re-navigate to task, no data loss     | P2       | Minor    |
| FAIL-009 | Deploy      | Deployment during active sessions          | Users actively working    | 1. Deploy new version while users online  2. Users continue                         | SPA refreshes gracefully, no broken state                    | P2       | Minor    |
| FAIL-010 | Data        | Orphaned records recovery                  | FK constraint failure      | 1. Invoice exists for deleted task  2. Admin views invoices                        | Orphaned records handled gracefully, no crash                | P2       | Minor    |

---

## 13. Logging & Audit Testing

| ID       | Category | Test Scenario                              | Preconditions              | Test Steps                                                                          | Expected Result                                              | Priority | Severity |
|----------|----------|--------------------------------------------|----------------------------|-------------------------------------------------------------------------------------|--------------------------------------------------------------|----------|----------|
| AUDT-001 | Audit    | Login action logged                        | Valid user exists           | 1. Login  2. Admin checks audit logs                                               | Entry: action=Login, user_id=correct, entity_type=auth       | P1       | Major    |
| AUDT-002 | Audit    | Task creation logged                       | Client creates task         | 1. Submit task  2. Admin checks audit logs                                         | Entry: action=Create, entity_type=task, entity_id=task_id    | P1       | Major    |
| AUDT-003 | Audit    | Invoice creation logged                    | Admin creates invoice       | 1. Generate quote  2. Check audit logs                                             | Entry: action=Create, entity_type=invoice                    | P1       | Major    |
| AUDT-004 | Audit    | Payment verification logged                | Admin verifies payment      | 1. Verify payment  2. Check audit logs                                             | Entry: action=Approve, entity_type=payment                   | P1       | Major    |
| AUDT-005 | Audit    | Agent assignment logged                    | Admin assigns agent         | 1. Assign agent  2. Check audit logs                                               | Entry: action=Assign, entity_type=task, payload has agent_id | P1       | Major    |
| AUDT-006 | Audit    | Status update logged                       | Admin changes task status   | 1. Update status  2. Check audit logs                                              | Entry: action=Update, entity_type=task, payload has status   | P1       | Major    |
| AUDT-007 | Audit    | Audit log search functionality             | Multiple log entries exist  | 1. Search by user email  2. Search by entity_type  3. Search by entity_id          | Correct filtered results for each search                     | P2       | Minor    |
| AUDT-008 | Audit    | Audit log date range filter                | Logs spanning multiple days | 1. Set date from/to  2. Observe results                                            | Only logs within date range shown                            | P2       | Minor    |
| AUDT-009 | Audit    | Audit log action type filter               | Logs with various actions   | 1. Filter by "Create"  2. Filter by "Delete"  3. Filter by "Login"                | Only matching action types shown                             | P2       | Minor    |
| AUDT-010 | Audit    | Audit log CSV export                       | Log entries exist           | 1. Click export CSV  2. Download file  3. Open CSV                                 | CSV contains all filtered entries with correct columns       | P2       | Minor    |
| AUDT-011 | Audit    | Audit log pagination                       | 50+ log entries             | 1. Navigate to audit logs  2. Page through results                                 | 15 entries per page, correct total page count                | P2       | Minor    |
| AUDT-012 | Audit    | Audit log color coding by action           | Mixed action log entries    | 1. View audit logs  2. Check row colors                                            | Login=blue, Create=green, Update=yellow, Delete=red          | P3       | Low      |
| AUDT-013 | Audit    | Status history timeline display            | Task with multiple transitions | 1. Open task detail  2. View timeline                                           | Chronological entries with timestamp, user, old→new status   | P1       | Major    |

---

## 14. Regression Testing Checklist

### Critical Path Regression (Run on every deployment)

| # | Test                                     | Covers                                  | Auto? |
|---|------------------------------------------|-----------------------------------------|-------|
| 1 | Client login + dashboard load            | AUTH-001, Dashboard rendering            | Yes   |
| 2 | Admin login + dashboard load             | AUTH-002, Dashboard rendering            | Yes   |
| 3 | Manager login + dashboard load           | AUTH-003, Dashboard rendering            | Yes   |
| 4 | Agent login + dashboard load             | AUTH-004, Dashboard rendering            | Yes   |
| 5 | Invalid login shows error                | AUTH-005                                 | Yes   |
| 6 | Client creates task                      | TASK-001                                 | Manual|
| 7 | Admin generates quote                    | QUOT-001                                 | Manual|
| 8 | Client uploads payment proof             | PAY-003                                  | Manual|
| 9 | Admin verifies payment                   | PAY-009                                  | Manual|
| 10| Admin assigns agent                      | ASGN-001                                 | Manual|
| 11| Agent starts and progresses task         | AGNT-002, AGNT-007                       | Manual|
| 12| Task reaches Completed status            | COMP-001                                 | Manual|
| 13| Notifications sent at each stage         | NOTF-001 through NOTF-006               | Manual|
| 14| All client routes load without crash     | Route smoke test (7 routes)              | Yes   |
| 15| All admin routes load without crash      | Route smoke test (15 routes)             | Yes   |
| 16| All manager routes load without crash    | Route smoke test (10 routes)             | Yes   |
| 17| All agent routes load without crash      | Route smoke test (4 routes)              | Yes   |
| 18| Marketing pages load                     | Home, Services, Pricing, About, Contact  | Yes   |
| 19| 404 page renders for unknown routes      | Error handling                           | Yes   |
| 20| Notification bell dropdown works         | NOTF-008                                 | Yes   |

### Feature-Specific Regression (Run when related code changes)

| Area Changed                 | Tests to Run                                                    |
|------------------------------|-----------------------------------------------------------------|
| Auth / Login component       | AUTH-001 to AUTH-021                                             |
| TaskForm component           | TASK-001 to TASK-014                                            |
| QuoteGenerationModal         | QUOT-001 to QUOT-011                                            |
| PaymentFlowModal             | PAY-001 to PAY-018, PAYX-001 to PAYX-010                       |
| AssignAgentModal             | ASGN-001 to ASGN-013                                           |
| AgentTasks / AgentTaskDetail | AGNT-001 to AGNT-014                                           |
| ManagerApprovals             | MGRA-001 to MGRA-008                                           |
| NotificationDropdown         | NOTF-001 to NOTF-016                                           |
| ManageTasks (Admin)          | Full E2E-001, COMP-001 to COMP-006                             |
| Supabase schema migration    | DB-001 to DB-015, full E2E-001                                  |
| PlatformLayout / Routing     | All route smoke tests, role access matrix                       |
| types.ts (enums)             | DB-007, full status transition validation                       |
| Registration component       | AUTH-017 to AUTH-021                                             |
| Payment Management           | PAY-009, PAY-010, PAYX-004 to PAYX-010                         |
| Audit Logs component         | AUDT-001 to AUDT-013                                           |

### Test Case Summary

| Category                           | Count | P0/Critical | P1/Major | P2/Minor | P3/Low |
|------------------------------------|-------|-------------|----------|----------|--------|
| Authentication & Session (AUTH)    | 21    | 7           | 10       | 4        | 0      |
| Task Creation (TASK)               | 14    | 3           | 7        | 4        | 0      |
| Quote & Invoice (QUOT)             | 11    | 2           | 7        | 2        | 0      |
| Payment Flow (PAY)                 | 18    | 4           | 7        | 7        | 0      |
| Agent Assignment (ASGN)            | 13    | 3           | 8        | 2        | 0      |
| Agent Processing (AGNT)            | 14    | 3           | 7        | 4        | 0      |
| Manager Approvals (MGRA)           | 8     | 2           | 2        | 4        | 0      |
| Task Completion (COMP)             | 6     | 1           | 4        | 1        | 0      |
| Notifications (NOTF)               | 16    | 3           | 5        | 8        | 0      |
| Extended Payment (PAYX)            | 10    | 2           | 4        | 4        | 0      |
| Error Handling (ERR)               | 11    | 3           | 7        | 1        | 0      |
| Edge Cases (EDGE)                  | 18    | 1           | 10       | 7        | 0      |
| Security (SEC)                     | 20    | 12          | 5        | 3        | 0      |
| Database & Data (DB)               | 15    | 5           | 7        | 3        | 0      |
| Performance (PERF)                 | 10    | 0           | 4        | 5        | 1      |
| Failure Recovery (FAIL)            | 10    | 2           | 5        | 3        | 0      |
| Audit & Logging (AUDT)             | 13    | 0           | 7        | 5        | 1      |
| **TOTAL**                          | **228** | **53**    | **106**  | **67**   | **2**  |

---

## Appendix A: Test Environment Requirements

| Component       | Requirement                                  |
|-----------------|----------------------------------------------|
| Browser         | Chromium (Playwright headless), Chrome, Edge  |
| Node.js         | v18+ (for Playwright runner)                 |
| Database        | Supabase PostgreSQL (cloud instance)         |
| Storage         | Supabase Storage (payment-proofs bucket)     |
| Test Data       | Seed users: Client, Admin, Manager, Agent    |
| Network         | Stable internet for Supabase API calls       |
| CI/CD           | GitHub Actions / Vercel deployment pipeline  |

## Appendix B: Test User Credentials

| Role    | Email                           | Password     | Status   |
|---------|---------------------------------|--------------|----------|
| Client  | adebayo.johnson@oneus.com       | Client@123   | Active   |
| Client  | fatima.bello@oneus.com          | Client@123   | Active   |
| Client  | chidi.okafor@oneus.com          | Client@123   | Active   |
| Agent   | emeka.nwankwo@oneus.com         | Agent@123    | Active   |
| Agent   | aisha.mohammed@oneus.com        | Agent@123    | Active   |
| Manager | oluwaseun.adeyemi@oneus.com     | Manager@123  | Active   |
| Admin   | admin@oneusglobal.com           | Admin@123    | Active   |
| Client  | grace.eze@oneus.com             | Client@123   | Inactive |

## Appendix C: Known Issues

| ID   | Description                                         | Impact               | Status       |
|------|-----------------------------------------------------|----------------------|--------------|
| KI-1 | ~~Admin credentials invalid~~ RESOLVED: admin@oneusglobal.com | None - all tests pass | Resolved |
| KI-2 | VITE_SUPABASE_SERVICE_ROLE_KEY exposed in client bundle | Security risk (P0) | Architectural|
| KI-3 | Card payment method not implemented                 | "Coming soon" shown  | By design    |
| KI-4 | No file size validation server-side (only client)   | Large uploads possible | Enhancement |

---

*End of QA Test Plan*
