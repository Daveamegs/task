import { chromium } from "playwright";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://uwebusdldwclhtcpkmxl.supabase.co";
const serviceRoleKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV3ZWJ1c2RsZHdjbGh0Y3BrbXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDg2ODgzMiwiZXhwIjoyMDg2NDQ0ODMyfQ.YCAvOw7kwnBSdZlpZ2LPXhzuquoNMJa0nAPbKDZHzbg";
const sb = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const BASE = "http://localhost:3000";
let passed = 0, failed = 0;

function assert(condition, label) {
  if (condition) { passed++; console.log(`  ✅ ${label}`); }
  else { failed++; console.log(`  ❌ ${label}`); }
}

async function resetPasswords() {
  const users = [
    { email: 'admin@oneusglobal.com', password: 'Admin@12345' },
    { email: 'adebayo.johnson@oneus.com', password: 'Client@123' },
    { email: 'oluwaseun.adeyemi@oneus.com', password: 'Manager@123' },
  ];
  const { data: { users: allUsers } } = await sb.auth.admin.listUsers();
  for (const u of users) {
    const found = allUsers.find(au => au.email === u.email);
    if (found) await sb.auth.admin.updateUserById(found.id, { password: u.password });
  }
  console.log("  Passwords reset.");
}

async function login(browser, email, password) {
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();
  await page.goto(BASE + "/login");
  await page.waitForSelector('input[type="email"]', { timeout: 10000 });
  await page.waitForTimeout(1000);
  await page.click('input[type="email"]', { clickCount: 3 });
  await page.keyboard.type(email, { delay: 20 });
  await page.click('input[type="password"]', { clickCount: 3 });
  await page.keyboard.type(password, { delay: 20 });
  await page.waitForTimeout(300);
  await page.click('button:has-text("Sign In")');
  try {
    await page.waitForSelector('text=Dashboard', { timeout: 10000 });
    console.log(`  Login ${email.split('@')[0]}: OK`);
  } catch {
    console.log(`  Login ${email.split('@')[0]}: FAILED (${page.url()})`);
  }
  return { context, page };
}

const fs = await import("fs");
if (!fs.existsSync("test-screenshots")) fs.mkdirSync("test-screenshots");

console.log("\n🔑 Resetting passwords...");
await resetPasswords();

const browser = await chromium.launch({ headless: false });

// ============================================================
// SETUP
// ============================================================
console.log("\n🔧 SETUP...");

const { data: clientProfile } = await sb.from("profiles").select("id").eq("email", "adebayo.johnson@oneus.com").single();
const clientId = clientProfile.id;
const { data: agentProfile } = await sb.from("profiles").select("id").eq("email", "emeka.nwankwo@oneus.com").single();
const agentId = agentProfile.id;

const taskId = crypto.randomUUID();
await sb.from("tasks").insert({
  id: taskId,
  client_id: clientId,
  service_type: "Timeline Fix Test",
  location: "Lagos",
  instructions: "Testing timeline and payment fixes",
  status: "Awaiting Report",
});

const invoiceId = crypto.randomUUID();
await sb.from("invoices").insert({
  id: invoiceId,
  task_id: taskId,
  amount: 50000,
  status: "unpaid",
  issued_at: new Date().toISOString(),
});

const paymentId = crypto.randomUUID();
await sb.from("payments").insert({
  id: paymentId,
  invoice_id: invoiceId,
  proof_url: "test-proof-url",
  status: "pending",
});

await sb.from("task_assignments").insert({ task_id: taskId, agent_id: agentId });

const taskIdShort = taskId.slice(0, 8).toUpperCase();
console.log(`  Task: ${taskIdShort}`);

// ============================================================
// TEST 1: Client timeline - "Awaiting Report" - single timeline
// ============================================================
console.log("\n📋 TEST 1: Client timeline (Awaiting Report) - single timeline");

const { context: c1, page: p1 } = await login(browser, "adebayo.johnson@oneus.com", "Client@123");

// Click My Tasks in sidebar
const myTasksLink = p1.locator('a:has-text("My Tasks")').first();
if (await myTasksLink.isVisible({ timeout: 3000 }).catch(() => false)) await myTasksLink.click();
await p1.waitForTimeout(3000);

// Find the task row and click "View Details" button
const taskRow1 = p1.locator(`tr:has-text("Timeline Fix Test")`).first();
if (await taskRow1.isVisible({ timeout: 5000 }).catch(() => false)) {
  const viewBtn = taskRow1.locator('button:has-text("View Details")');
  if (await viewBtn.isVisible()) {
    await viewBtn.click();
  } else {
    await taskRow1.click();
  }
  await p1.waitForTimeout(2000);

  // Count "Progress Timeline" headers in the modal
  const headers = await p1.locator('h4:has-text("Progress Timeline")').count();
  assert(headers === 1, `Timeline appears once for "Awaiting Report" (found ${headers})`);

  // Also check via full text
  const body = await p1.locator('.fixed.inset-0').first().textContent().catch(() => "");
  const matches = (body.match(/Progress Timeline/g) || []).length;
  assert(matches === 1, `"Progress Timeline" text once in modal (found ${matches})`);

  await p1.screenshot({ path: "test-screenshots/fix-01-timeline.png" });
  console.log("  📸 fix-01-timeline.png");
} else {
  await p1.screenshot({ path: "test-screenshots/fix-01-debug.png" });
  assert(false, "Task not found in client list");
}
await c1.close();

// ============================================================
// TEST 2: Client timeline "In Progress" - single timeline
// ============================================================
console.log("\n📋 TEST 2: Client timeline (In Progress) - single timeline");

await sb.from("tasks").update({ status: "In Progress" }).eq("id", taskId);

const { context: c2, page: p2 } = await login(browser, "adebayo.johnson@oneus.com", "Client@123");
const link2 = p2.locator('a:has-text("My Tasks")').first();
if (await link2.isVisible({ timeout: 3000 }).catch(() => false)) await link2.click();
await p2.waitForTimeout(3000);

const taskRow2 = p2.locator(`tr:has-text("Timeline Fix Test")`).first();
if (await taskRow2.isVisible({ timeout: 5000 }).catch(() => false)) {
  const viewBtn2 = taskRow2.locator('button:has-text("View Details")');
  if (await viewBtn2.isVisible()) await viewBtn2.click();
  else await taskRow2.click();
  await p2.waitForTimeout(2000);

  const headers2 = await p2.locator('h4:has-text("Progress Timeline")').count();
  assert(headers2 === 1, `Timeline once for "In Progress" (found ${headers2})`);

  await p2.screenshot({ path: "test-screenshots/fix-02-timeline.png" });
  console.log("  📸 fix-02-timeline.png");
} else {
  assert(false, "Task not found for In Progress");
}
await c2.close();

// ============================================================
// TEST 3: Admin confirms payment -> invoice status becomes "paid"
// ============================================================
console.log("\n📋 TEST 3: Admin payment confirm -> invoice = paid");

await sb.from("tasks").update({ status: "Payment Pending" }).eq("id", taskId);
await sb.from("invoices").update({ status: "unpaid" }).eq("id", invoiceId);
await sb.from("payments").update({ status: "pending" }).eq("id", paymentId);

const { data: before } = await sb.from("invoices").select("status").eq("id", invoiceId).single();
assert(before?.status === "unpaid", `Invoice starts "unpaid"`);

const { context: c3, page: p3 } = await login(browser, "admin@oneusglobal.com", "Admin@12345");

// Navigate to Task Management
const tmLink = p3.locator('a:has-text("Task Management")').first();
if (await tmLink.isVisible({ timeout: 3000 }).catch(() => false)) await tmLink.click();
await p3.waitForTimeout(3000);

// Search for our task
const searchBox = p3.locator('input[placeholder*="Search"]').first();
if (await searchBox.isVisible()) {
  await searchBox.fill(taskIdShort);
  await p3.waitForTimeout(1500);
}

const taskRow3 = p3.locator(`tr:has-text("${taskIdShort}")`).first();
if (await taskRow3.isVisible({ timeout: 3000 }).catch(() => false)) {
  const rowText = await taskRow3.textContent();
  assert(rowText.toUpperCase().includes("UNPAID"), `Admin sees UNPAID initially`);

  // Set up console listener BEFORE opening modal
  const consoleLogs3 = [];
  p3.on('console', msg => consoleLogs3.push(`[${msg.type()}] ${msg.text()}`));

  // Click Verify
  const verifyBtn = taskRow3.locator('button:has-text("Verify")');
  await verifyBtn.click();
  await p3.waitForTimeout(5000); // Extra time for async queries

  // Scroll down in the modal body to reveal Payment Verification section
  const modalBody = p3.locator('.overflow-y-auto').first();
  if (await modalBody.isVisible()) {
    await modalBody.evaluate(el => el.scrollTop = el.scrollHeight);
    await p3.waitForTimeout(2000);
  }

  // Capture console logs
  const consoleLogs = [];
  p3.on('console', msg => consoleLogs.push(`[${msg.type()}] ${msg.text()}`));

  // Wait longer for async payment loading
  await p3.waitForTimeout(3000);

  // Scroll down
  const modalScroll = p3.locator('.flex-1.overflow-y-auto').first();
  if (await modalScroll.isVisible()) {
    await modalScroll.evaluate(el => el.scrollTop = el.scrollHeight);
    await p3.waitForTimeout(1000);
  }

  // Check for Payment Verification text
  const paymentSection = await p3.locator('text=Payment Verification').isVisible().catch(() => false);
  console.log(`  Payment Verification section visible: ${paymentSection}`);

  // Look for Confirm Payment
  const confirmBtn = p3.locator('button:has-text("Confirm Payment")');
  const confirmVisible = await confirmBtn.isVisible({ timeout: 3000 }).catch(() => false);

  if (!confirmVisible) {
    // Print console logs from the component
    const relevant = consoleLogs3.filter(l => l.includes('TaskDetailAdmin') || l.includes('error') || l.includes('Error'));
    console.log(`  Console logs (${relevant.length}):`);
    relevant.forEach(l => console.log(`    ${l}`));
    if (relevant.length === 0) {
      console.log(`  All console logs (${consoleLogs3.length}):`);
      consoleLogs3.slice(0, 15).forEach(l => console.log(`    ${l}`));
    }

    // Debug: query Supabase directly from browser context
    const debugResult = await p3.evaluate(async (tid) => {
      try {
        // @ts-ignore - window.__supabaseAdmin might not exist
        const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
        const sb = createClient(
          "https://uwebusdldwclhtcpkmxl.supabase.co",
          "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV3ZWJ1c2RsZHdjbGh0Y3BrbXhsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MDg2ODgzMiwiZXhwIjoyMDg2NDQ0ODMyfQ.YCAvOw7kwnBSdZlpZ2LPXhzuquoNMJa0nAPbKDZHzbg"
        );
        const { data: invoices, error: ie } = await sb.from("invoices").select("id").eq("task_id", tid);
        if (ie) return `Invoice error: ${ie.message}`;
        if (!invoices || invoices.length === 0) return `No invoices found for task ${tid}`;
        const { data: payments, error: pe } = await sb.from("payments").select("id, status").eq("invoice_id", invoices[0].id);
        if (pe) return `Payment error: ${pe.message}`;
        return `Found ${invoices.length} invoices, ${payments?.length || 0} payments. Invoice ID: ${invoices[0].id}, Payment: ${JSON.stringify(payments?.[0])}`;
      } catch (e) {
        return `Error: ${e.message}`;
      }
    }, taskId);
    console.log(`  Browser DB debug: ${debugResult}`);
  }

  if (confirmVisible) {
    await confirmBtn.click();
    await p3.waitForTimeout(3000);

    // Verify DB
    const { data: invoiceAfter } = await sb.from("invoices").select("status").eq("id", invoiceId).single();
    assert(invoiceAfter?.status === "paid", `Invoice = "paid" in DB (got: ${invoiceAfter?.status})`);

    const { data: taskAfter } = await sb.from("tasks").select("status").eq("id", taskId).single();
    assert(taskAfter?.status === "Paid", `Task = "Paid" (got: ${taskAfter?.status})`);

    // Reload and check payment column
    // Close modal first
    const closeBtn = p3.locator('button:has-text("Close")').first();
    if (await closeBtn.isVisible()) await closeBtn.click();
    await p3.waitForTimeout(500);

    await tmLink.click();
    await p3.waitForTimeout(3000);
    if (await searchBox.isVisible()) {
      await searchBox.fill(taskIdShort);
      await p3.waitForTimeout(1500);
    }

    const rowAfter = p3.locator(`tr:has-text("${taskIdShort}")`).first();
    if (await rowAfter.isVisible({ timeout: 3000 }).catch(() => false)) {
      const afterText = await rowAfter.textContent();
      assert(afterText.toUpperCase().includes("PAID") && !afterText.toUpperCase().includes("UNPAID"),
        `Payment column shows PAID (not UNPAID)`);
    }

    await p3.screenshot({ path: "test-screenshots/fix-03-after.png" });
    console.log("  📸 fix-03-after.png");
  } else {
    await p3.screenshot({ path: "test-screenshots/fix-03-no-confirm.png" });
    console.log("  📸 fix-03-no-confirm.png - Confirm button still not visible");
    assert(false, "Confirm Payment not visible (payment lookup may still fail)");
  }
} else {
  await p3.screenshot({ path: "test-screenshots/fix-03-debug.png" });
  assert(false, "Task not found in admin");
}
await c3.close();

// ============================================================
// TEST 4: Manager sees PAID payment status
// ============================================================
console.log("\n📋 TEST 4: Manager sees PAID");

// Ensure paid state
await sb.from("invoices").update({ status: "paid" }).eq("id", invoiceId);
await sb.from("tasks").update({ status: "Paid" }).eq("id", taskId);

const { context: c4, page: p4 } = await login(browser, "oluwaseun.adeyemi@oneus.com", "Manager@123");
const tmLink2 = p4.locator('a:has-text("Task Management")').first();
if (await tmLink2.isVisible({ timeout: 3000 }).catch(() => false)) await tmLink2.click();
await p4.waitForTimeout(3000);

const mgrSearch = p4.locator('input[placeholder*="Search"]').first();
if (await mgrSearch.isVisible()) {
  await mgrSearch.fill(taskIdShort);
  await p4.waitForTimeout(1500);
}

const taskRow4 = p4.locator(`tr:has-text("${taskIdShort}")`).first();
if (await taskRow4.isVisible({ timeout: 5000 }).catch(() => false)) {
  const mgrText = await taskRow4.textContent();
  assert(mgrText.toUpperCase().includes("PAID"), `Manager sees PAID`);
  await p4.screenshot({ path: "test-screenshots/fix-04-manager.png" });
  console.log("  📸 fix-04-manager.png");
} else {
  assert(false, "Manager task not found");
}
await c4.close();

// ============================================================
// CLEANUP
// ============================================================
console.log("\n🧹 Cleanup...");
await sb.from("task_assignments").delete().eq("task_id", taskId);
await sb.from("payments").delete().eq("id", paymentId);
await sb.from("invoices").delete().eq("id", invoiceId);
await sb.from("task_status_history").delete().eq("task_id", taskId);
await sb.from("task_notes").delete().eq("task_id", taskId);
await sb.from("tasks").delete().eq("id", taskId);

// Also clean up leftover test tasks from previous runs
await sb.from("tasks").delete().eq("service_type", "Timeline Test Task");
await sb.from("tasks").delete().eq("service_type", "Timeline Fix Test").neq("id", taskId);

// ============================================================
// RESULTS
// ============================================================
console.log("\n" + "=".repeat(50));
console.log(`RESULTS: ${passed}/${passed + failed} passed`);
if (failed > 0) console.log(`  ${failed} FAILED`);
else console.log("  ALL PASSED ✅");
console.log("=".repeat(50));

await browser.close();
process.exit(failed > 0 ? 1 : 0);
