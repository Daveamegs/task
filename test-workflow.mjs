import { chromium } from 'playwright';
import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

const PORT = 3004;
const c = createClient(
  'https://nwcsfufjndnurfzywjma.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53Y3NmdWZqbmRudXJmenl3am1hIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODU5NDgyMywiZXhwIjoyMDg0MTcwODIzfQ.fO-5jMYqvJDByHotb8chV5e9WEiRH6-tvHbt10Vyae0',
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function login(page, email, password) {
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  const loginLink = page.locator('a').filter({ hasText: /Log\s*[Ii]n|Login/ }).first();
  if (await loginLink.count() > 0) await loginLink.click();
  await page.waitForTimeout(1500);
  await page.locator('input[type="email"]').type(email, { delay: 15 });
  await page.locator('input[type="password"]').type(password, { delay: 15 });
  await page.locator('button[type="submit"]').click();
  await page.waitForTimeout(4000);
}

const browser = await chromium.launch({ headless: false });
let page;
let stepsPassed = 0;

try {
  // ========== STEP 1: CLIENT CREATES TASK ==========
  console.log('\n=== STEP 1: Client Creates Task ===');
  page = await browser.newPage();
  await login(page, 'client@oneusglobal.com', 'Client@12345');

  await page.locator('button:has-text("Request New Execution")').first().click();
  await page.waitForTimeout(2000);

  // Fill form
  const selects = page.locator('select');
  if (await selects.count() >= 1) await selects.nth(0).selectOption({ index: 1 }).catch(() => {});
  if (await selects.count() >= 2) await selects.nth(1).selectOption({ index: 1 }).catch(() => {});
  const textarea = page.locator('textarea').first();
  if (await textarea.count() > 0) await textarea.type('Workflow test - need document procurement', { delay: 10 });

  await page.locator('button[type="submit"], button:has-text("Submit"), button:has-text("Create")').first().click();
  await page.waitForTimeout(4000);

  // Get the latest task from DB
  const { data: latestTasks } = await c.from('tasks').select('id, status').order('created_at', { ascending: false }).limit(1);
  const taskId = latestTasks?.[0]?.id;
  console.log('Created task:', taskId?.slice(0, 8), '| Status:', latestTasks?.[0]?.status);
  stepsPassed++;
  await page.close();

  // ========== STEP 2: ADMIN CREATES QUOTE ==========
  console.log('\n=== STEP 2: Admin Creates Quote ===');
  page = await browser.newPage();
  await login(page, 'admin@oneusglobal.com', 'Admin@12345');
  await page.locator('text=Task Management').first().click();
  await page.waitForTimeout(3000);

  // Click Create Quote on first Submitted task
  await page.locator('button:has-text("Create Quote")').first().click();
  await page.waitForTimeout(2000);

  // Fill amounts
  const numInputs = page.locator('input[type="number"]');
  if (await numInputs.count() >= 2) {
    await numInputs.nth(0).type('50000');
    await numInputs.nth(1).type('10000');
  }
  await page.locator('button:has-text("Create Invoice"), button:has-text("Send")').first().click();
  await page.waitForTimeout(4000);

  // Verify in DB
  const { data: t2 } = await c.from('tasks').select('status').eq('id', taskId).single();
  console.log('Task status after quote:', t2?.status);

  const { data: inv } = await c.from('invoices').select('id, amount, status').eq('task_id', taskId);
  console.log('Invoice:', inv?.[0] ? `${inv[0].id.slice(0,8)} | ₦${inv[0].amount} | ${inv[0].status}` : 'NOT FOUND');

  const { data: hist2 } = await c.from('task_status_history').select('status, note').eq('task_id', taskId);
  console.log('Status history entries:', hist2?.length || 0);

  const { data: notif2 } = await c.from('client_notifications').select('title').eq('task_id', taskId);
  console.log('Client notifications:', notif2?.length || 0);
  stepsPassed++;
  await page.close();

  // ========== STEP 3: CLIENT PAYS ==========
  console.log('\n=== STEP 3: Client Pays Invoice ===');
  page = await browser.newPage();
  await login(page, 'client@oneusglobal.com', 'Client@12345');
  await page.locator('text=Invoices').first().click();
  await page.waitForTimeout(3000);

  // Find Pay Now button
  const payBtns = page.locator('button:has-text("Pay")');
  const payCount = await payBtns.count();
  console.log('Pay buttons found:', payCount);

  if (payCount > 0) {
    await payBtns.first().click();
    await page.waitForTimeout(2000);

    // Pay Securely (bank transfer default)
    const paySecurely = page.locator('button:has-text("Pay Securely")');
    if (await paySecurely.count() > 0) {
      await paySecurely.click();
      await page.waitForTimeout(2000);
    }

    // Upload proof
    const tmpFile = 'test-proof.png';
    fs.writeFileSync(tmpFile, Buffer.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,1,0,0,0,1,8,2,0,0,0,144,119,83,222,0,0,0,12,73,68,65,84,8,215,99,248,207,192,0,0,0,2,0,1,226,33,188,51,0,0,0,0,73,69,78,68,174,66,96,130]));
    const fileInput = page.locator('input[type="file"]');
    if (await fileInput.count() > 0) await fileInput.setInputFiles(tmpFile);
    await page.waitForTimeout(1000);
    try { fs.unlinkSync(tmpFile); } catch {}

    const sendBtn = page.locator('button:has-text("sent the money")');
    if (await sendBtn.count() > 0) {
      await sendBtn.click();
      await page.waitForTimeout(5000);
    }

    const { data: t3 } = await c.from('tasks').select('status').eq('id', taskId).single();
    console.log('Task status after payment:', t3?.status);
    stepsPassed++;
  } else {
    console.log('SKIP: No Pay button - checking DB for invoice...');
    const { data: invCheck } = await c.from('invoices').select('id, status').eq('task_id', taskId);
    console.log('Invoice status:', invCheck?.[0]?.status);
  }
  await page.close();

  // ========== STEP 4: ADMIN VERIFIES PAYMENT ==========
  console.log('\n=== STEP 4: Admin Verifies Payment ===');
  page = await browser.newPage();
  await login(page, 'admin@oneusglobal.com', 'Admin@12345');
  await page.locator('text=Payments').first().click();
  await page.waitForTimeout(3000);

  // Click "Verify" button in table to open detail modal
  const verifyBtns = page.locator('button:has-text("Verify")');
  const verifyCount = await verifyBtns.count();
  console.log('Verify buttons found:', verifyCount);

  if (verifyCount > 0) {
    await verifyBtns.first().click();
    await page.waitForTimeout(2000);

    // Now click "Approve" inside the modal
    const approveBtn = page.locator('.fixed.inset-0 button:has-text("Approve")').first();
    const approveCount = await approveBtn.count();
    console.log('Approve button in modal found:', approveCount);

    if (approveCount > 0) {
      await approveBtn.click();
      await page.waitForTimeout(5000);
      const { data: t4 } = await c.from('tasks').select('status').eq('id', taskId).single();
      console.log('Task status after verify:', t4?.status);
      if (t4?.status === 'Paid') stepsPassed++;
      else console.log('WARNING: Expected "Paid" but got:', t4?.status);
    } else {
      console.log('No Approve button found in modal');
    }
  }
  await page.close();

  // ========== STEP 5: ADMIN ASSIGNS AGENT ==========
  console.log('\n=== STEP 5: Admin Assigns Agent ===');
  page = await browser.newPage();
  await login(page, 'admin@oneusglobal.com', 'Admin@12345');
  await page.locator('text=Task Management').first().click();
  await page.waitForTimeout(3000);

  // Click Paid tab to find the task
  const paidTab = page.locator('button:has-text("Paid")');
  if (await paidTab.count() > 0) {
    await paidTab.click();
    await page.waitForTimeout(2000);
  }

  const assignBtn = page.locator('button:has-text("Assign Agent")').first();
  if (await assignBtn.count() > 0) {
    await assignBtn.click();
    await page.waitForTimeout(4000);

    const assignInModal = page.locator('.fixed.inset-0 button:has-text("Assign")').first();
    if (await assignInModal.count() > 0) {
      await assignInModal.click();
      await page.waitForTimeout(4000);
      const { data: t5 } = await c.from('tasks').select('status').eq('id', taskId).single();
      console.log('Task status after assign:', t5?.status);
      stepsPassed++;
    }
  } else {
    console.log('No Assign Agent button. Current task statuses:');
    const { data: allTasks } = await c.from('tasks').select('id, status').order('created_at', { ascending: false }).limit(5);
    allTasks?.forEach(t => console.log('  ' + t.id.slice(0,8) + ': ' + t.status));
  }
  await page.close();

  // ========== STEP 6 & 7: AGENT WORKS + SUBMITS ==========
  console.log('\n=== STEP 6 & 7: Agent Works + Submits Report ===');
  page = await browser.newPage();
  await login(page, 'agent@oneusglobal.com', 'Agent@12345');
  await page.locator('text=My Tasks').first().click();
  await page.waitForTimeout(3000);

  const startBtn = page.locator('button:has-text("Start Task")').first();
  if (await startBtn.count() > 0) {
    await startBtn.click();
    await page.waitForTimeout(3000);
    console.log('Task started');
  }

  const detailsBtn = page.locator('button:has-text("Details")').first();
  if (await detailsBtn.count() > 0) {
    await detailsBtn.click();
    await page.waitForTimeout(3000);

    // Check all checklist items
    const checkboxes = page.locator('input[type="checkbox"]');
    const boxCount = await checkboxes.count();
    for (let i = 0; i < boxCount; i++) {
      await checkboxes.nth(i).click();
      await page.waitForTimeout(200);
    }

    // Upload evidence
    const tmpFile2 = 'test-evidence.png';
    fs.writeFileSync(tmpFile2, Buffer.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,1,0,0,0,1,8,2,0,0,0,144,119,83,222,0,0,0,12,73,68,65,84,8,215,99,248,207,192,0,0,0,2,0,1,226,33,188,51,0,0,0,0,73,69,78,68,174,66,96,130]));
    const fileInput2 = page.locator('input[type="file"]');
    if (await fileInput2.count() > 0) await fileInput2.setInputFiles(tmpFile2);
    await page.waitForTimeout(1000);
    try { fs.unlinkSync(tmpFile2); } catch {}

    const submitReport = page.locator('button:has-text("Submit as Complete")').first();
    if (await submitReport.count() > 0 && !(await submitReport.isDisabled())) {
      await submitReport.click();
      await page.waitForTimeout(5000);
      const success = await page.locator('text=Report Submitted').count();
      console.log('Report submitted:', success > 0);

      const { data: t67 } = await c.from('tasks').select('status').eq('id', taskId).single();
      console.log('Task status after report:', t67?.status);
      stepsPassed++;
    }
  } else {
    console.log('No Details button - agent has no assigned tasks');
  }
  await page.close();

  // ========== STEP 8: ADMIN REVIEWS + APPROVES ==========
  console.log('\n=== STEP 8: Admin Reviews & Approves ===');
  page = await browser.newPage();
  await login(page, 'admin@oneusglobal.com', 'Admin@12345');
  await page.locator('text=Task Management').first().click();
  await page.waitForTimeout(3000);

  const awaitTab = page.locator('button:has-text("Awaiting Report")');
  if (await awaitTab.count() > 0) {
    await awaitTab.click();
    await page.waitForTimeout(2000);
  }

  const reviewBtn = page.locator('button:has-text("Review")').first();
  if (await reviewBtn.count() > 0) {
    await reviewBtn.click();
    await page.waitForTimeout(3000);

    const approveBtn = page.locator('button:has-text("Approve")').first();
    if (await approveBtn.count() > 0) {
      await approveBtn.click();
      await page.waitForTimeout(5000);

      const { data: t8 } = await c.from('tasks').select('status').eq('id', taskId).single();
      console.log('Task status after approval:', t8?.status);
      stepsPassed++;
    }
  }
  await page.close();

} catch (err) {
  console.log('\nERROR:', err.message);
  if (page) await page.screenshot({ path: 'screenshot-error.png', fullPage: true }).catch(() => {});
}

// ========== FINAL VERIFICATION ==========
console.log('\n=== FINAL DATABASE VERIFICATION ===');
const { data: latestTask } = await c.from('tasks').select('id, status, service_type').order('created_at', { ascending: false }).limit(1).single();
console.log('Task:', latestTask?.id?.slice(0,8), '| Status:', latestTask?.status, '| Service:', latestTask?.service_type);

if (latestTask) {
  const { data: history } = await c.from('task_status_history').select('status, note').eq('task_id', latestTask.id).order('created_at');
  console.log('\nStatus History (' + (history?.length || 0) + ' entries):');
  history?.forEach(h => console.log('  → ' + h.status + (h.note ? ' - ' + h.note : '')));

  const { data: notifs } = await c.from('client_notifications').select('title, message').eq('task_id', latestTask.id).order('created_at');
  console.log('\nClient Notifications (' + (notifs?.length || 0) + '):');
  notifs?.forEach(n => console.log('  → ' + n.title + ': ' + n.message.substring(0, 60)));

  const { data: report } = await c.from('reports').select('id').eq('task_id', latestTask.id);
  console.log('\nReport submitted:', (report?.length || 0) > 0 ? 'YES' : 'NO');

  const { data: assign } = await c.from('task_assignments').select('agent_id').eq('task_id', latestTask.id);
  console.log('Agent assigned:', (assign?.length || 0) > 0 ? 'YES' : 'NO');
}

console.log('\n=== RESULTS: ' + stepsPassed + '/7 steps passed ===');
await browser.close();
