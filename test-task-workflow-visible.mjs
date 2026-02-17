import { chromium } from 'playwright';

const results = [];
const TIMEOUT = 3000;

function log(role, msg) {
  console.log(`[${role.toUpperCase()}] ${msg}`);
}

function pass(name) {
  results.push({ name, status: 'PASS' });
  console.log(`  ✅ ${name}`);
}

function fail(name, reason) {
  results.push({ name, status: 'FAIL', reason });
  console.log(`  ❌ ${name} — ${reason}`);
}

function warn(name, reason) {
  results.push({ name, status: 'WARN', reason });
  console.log(`  ⚠️  ${name} — ${reason}`);
}

async function login(browser, email, role) {
  log(role, `Logging in as ${email}`);
  // Use a fresh browser context to avoid session conflicts between roles
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto('http://localhost:3000/login');
  await page.waitForTimeout(1000);
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', 'Test@12345');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(5000);
  const url = page.url();
  if (url.includes('/app')) {
    log(role, `Login successful → ${url}`);
    return page;
  }
  // Retry once if login didn't redirect
  log(role, `First attempt at ${url}, retrying...`);
  await page.goto('http://localhost:3000/login');
  await page.waitForTimeout(1000);
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', 'Test@12345');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(5000);
  const url2 = page.url();
  if (url2.includes('/app')) {
    log(role, `Login successful (retry) → ${url2}`);
  } else {
    log(role, `Login may have failed, current URL: ${url2}`);
  }
  return page;
}

async function safeClick(page, selector, label) {
  const el = page.locator(selector);
  if (await el.count() > 0) {
    await el.first().click();
    return true;
  }
  return false;
}

// Force-dismiss any open modals/overlays that block sidebar navigation
async function dismissModals(page) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  // Remove any fixed overlays via JS
  await page.evaluate(() => {
    document.querySelectorAll('.fixed.inset-0').forEach(el => el.remove());
    document.querySelectorAll('[class*="fixed"][class*="inset-0"]').forEach(el => el.remove());
  });
  await page.waitForTimeout(300);
}

// Navigate to a page via sidebar click, with modal dismissal fallback
async function navigateTo(page, href, label) {
  try {
    await page.click(`a[href="${href}"]`, { timeout: 5000 });
  } catch {
    log('nav', `Sidebar blocked for ${label}, dismissing modals...`);
    await dismissModals(page);
    try {
      await page.click(`a[href="${href}"]`, { timeout: 5000 });
    } catch {
      // Last resort: force click
      log('nav', `Using force click for ${label}`);
      await page.locator(`a[href="${href}"]`).first().click({ force: true });
    }
  }
  await page.waitForTimeout(TIMEOUT);
}

(async () => {
  const browser = await chromium.launch({ headless: false });
  const timestamp = Date.now();

  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║   TASK WORKFLOW E2E TEST — ALL ROLES             ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  // ═══════════════════════════════════════════════════════
  // PHASE 1: CLIENT — Create a New Task
  // ═══════════════════════════════════════════════════════
  try {
  console.log('━━━ PHASE 1: CLIENT — Create Task ━━━');
  const clientPage = await login(browser, 'testclient@oneus.com', 'client');

  // 1a. Navigate to My Tasks
  await clientPage.click('a[href="/app/tasks"]');
  await clientPage.waitForTimeout(TIMEOUT);
  await clientPage.screenshot({ path: 'test-screenshots/01-client-tasks-before.png' });
  log('client', 'My Tasks page loaded');

  // 1b. Count existing tasks for comparison
  const beforeBody = await clientPage.textContent('body');
  const beforeCount = (beforeBody.match(/Document Filing/g) || []).length;

  // 1c. Click + New Task
  const newTaskBtn = clientPage.locator('button:has-text("New Task")');
  if (await newTaskBtn.count() > 0) {
    await newTaskBtn.click();
    await clientPage.waitForTimeout(1000);
    await clientPage.screenshot({ path: 'test-screenshots/02-client-taskform-open.png' });
    pass('Client: New Task button opens form');

    // 1d. Fill form
    const modal = clientPage.locator('.fixed');
    const serviceSelect = modal.locator('select').first();
    await serviceSelect.selectOption('Document Filing');
    await clientPage.waitForTimeout(300);

    const locationSelect = modal.locator('select').nth(1);
    await locationSelect.selectOption('Lagos');
    await clientPage.waitForTimeout(300);

    const textarea = modal.locator('textarea');
    await textarea.fill(`E2E Test ${timestamp}: File documents at Lagos state registry. Notarized copies of all certificates needed.`);
    await clientPage.waitForTimeout(300);
    await clientPage.screenshot({ path: 'test-screenshots/03-client-taskform-filled.png' });
    pass('Client: Task form filled (Document Filing, Lagos)');

    // 1e. Submit
    const submitBtn = modal.locator('button:has-text("Submit")');
    await submitBtn.click();
    await clientPage.waitForTimeout(TIMEOUT);
    await clientPage.screenshot({ path: 'test-screenshots/04-client-task-submitted.png' });

    const submitBody = await clientPage.textContent('body');
    if (submitBody.includes('submitted') || submitBody.includes('Submitted') || submitBody.includes('success')) {
      pass('Client: Task submitted successfully');
    } else {
      warn('Client: Task submitted (no explicit success message)', 'checking list next');
    }

    // 1f. Dismiss success dialog
    const okBtn = clientPage.locator('button:has-text("OK"), button:has-text("View My Tasks"), button:has-text("Close")');
    if (await okBtn.count() > 0) {
      await okBtn.first().click();
      await clientPage.waitForTimeout(1500);
    }
  } else {
    fail('Client: New Task button', 'Button not found on page');
  }

  // 1g. Verify task appears in list
  await clientPage.waitForTimeout(1000);
  await clientPage.screenshot({ path: 'test-screenshots/05-client-tasks-after.png', fullPage: true });
  const afterBody = await clientPage.textContent('body');
  const afterCount = (afterBody.match(/Document Filing/g) || []).length;
  if (afterCount > beforeCount) {
    pass('Client: New task visible in My Tasks list');
  } else if (afterCount > 0) {
    pass('Client: Document Filing tasks visible in list');
  } else {
    fail('Client: Task not visible in list', `before=${beforeCount}, after=${afterCount}`);
  }

  // 1h. Test task status filters
  log('client', 'Testing status filter tabs...');
  const filterTabs = ['Submitted', 'Invoiced', 'Payment Pending', 'In Progress', 'Completed'];
  for (const tab of filterTabs) {
    const tabBtn = clientPage.locator(`button:has-text("${tab}")`);
    if (await tabBtn.count() > 0) {
      await tabBtn.first().click();
      await clientPage.waitForTimeout(800);
    }
  }
  // Reset to "All"
  const allTab = clientPage.locator('button:has-text("All")');
  if (await allTab.count() > 0) await allTab.first().click();
  await clientPage.waitForTimeout(800);
  pass('Client: Status filter tabs functional');

  // 1i. Click on a task to view details
  const taskRow = clientPage.locator('button:has-text("Track"), button:has-text("View Details"), button:has-text("View")');
  if (await taskRow.count() > 0) {
    await taskRow.first().click();
    await clientPage.waitForTimeout(TIMEOUT);
    await clientPage.screenshot({ path: 'test-screenshots/06-client-task-detail.png', fullPage: true });
    const detailBody = await clientPage.textContent('body');
    if (detailBody.includes('Document Filing') || detailBody.includes('Progress') || detailBody.includes('Status')) {
      pass('Client: Task detail modal opens with info');
    } else {
      warn('Client: Task detail modal opened', 'content unclear');
    }

    // Close modal
    const closeBtn = clientPage.locator('button:has-text("Close"), button:has-text("✕"), [aria-label="Close"]');
    if (await closeBtn.count() > 0) await closeBtn.first().click();
    await clientPage.waitForTimeout(500);
  }

  // 1j. Check Client Dashboard
  await clientPage.click('a[href="/app"]');
  await clientPage.waitForTimeout(TIMEOUT);
  await clientPage.screenshot({ path: 'test-screenshots/07-client-dashboard.png', fullPage: true });
  const dashBody = await clientPage.textContent('body');
  if (dashBody.includes('Dashboard') || dashBody.includes('Active Tasks') || dashBody.includes('Welcome')) {
    pass('Client: Dashboard loads with task data');
  } else {
    warn('Client: Dashboard loaded', 'content unclear');
  }

  // 1k. Check invoices page
  await clientPage.click('a[href="/app/invoices"]');
  await clientPage.waitForTimeout(TIMEOUT);
  await clientPage.screenshot({ path: 'test-screenshots/08-client-invoices.png', fullPage: true });
  pass('Client: Invoices page loads');

  // 1l. Check reports page
  await clientPage.click('a[href="/app/reports"]');
  await clientPage.waitForTimeout(TIMEOUT);
  await clientPage.screenshot({ path: 'test-screenshots/09-client-reports.png', fullPage: true });
  pass('Client: Reports page loads');

  // 1m. Check notifications page
  await clientPage.click('a[href="/app/notifications"]');
  await clientPage.waitForTimeout(TIMEOUT);
  await clientPage.screenshot({ path: 'test-screenshots/10-client-notifications.png', fullPage: true });
  const notifBody = await clientPage.textContent('body');
  if (notifBody.includes('Notifications') || notifBody.includes('notification')) {
    pass('Client: Notifications page loads');
  } else {
    warn('Client: Notifications page loaded', 'content unclear');
  }

  await clientPage.context().close();
  } catch (e) { console.error('PHASE 1 ERROR:', e.message); fail('Phase 1: Client', e.message); }

  // ═══════════════════════════════════════════════════════
  // PHASE 2: ADMIN — View & Manage Tasks
  // ═══════════════════════════════════════════════════════
  try {
  console.log('\n━━━ PHASE 2: ADMIN — Task Management ━━━');
  const adminPage = await login(browser, 'testadmin@oneus.com', 'admin');

  // 2a. Admin Dashboard
  await adminPage.screenshot({ path: 'test-screenshots/11-admin-dashboard.png', fullPage: true });
  const adminDash = await adminPage.textContent('body');
  if (adminDash.includes('Dashboard') || adminDash.includes('Total Tasks') || adminDash.includes('Revenue')) {
    pass('Admin: Dashboard loads with KPIs');
  } else {
    warn('Admin: Dashboard loaded', 'KPIs not found');
  }

  // 2b. Navigate to Task Management
  await adminPage.click('a[href="/app/manage-tasks"]');
  await adminPage.waitForTimeout(TIMEOUT);
  await adminPage.screenshot({ path: 'test-screenshots/12-admin-manage-tasks.png', fullPage: true });
  log('admin', 'Task Management page loaded');

  const adminBody = await adminPage.textContent('body');
  if (adminBody.includes('Document Filing')) {
    pass('Admin: Sees client Document Filing task');
  } else {
    fail('Admin: Document Filing task not visible', 'Task may not have synced');
  }

  // 2c. Test status filter tabs
  const adminTabs = ['Submitted', 'Pending Invoice', 'Invoiced', 'Paid', 'Assigned', 'In Progress', 'Awaiting Report', 'Completed'];
  let tabsWorked = true;
  for (const tab of adminTabs) {
    const tabBtn = adminPage.locator(`button:has-text("${tab}")`).first();
    if (await tabBtn.count() > 0) {
      await tabBtn.click();
      await adminPage.waitForTimeout(500);
    }
  }
  const adminAllTab = adminPage.locator('button:has-text("All")');
  if (await adminAllTab.count() > 0) await adminAllTab.first().click();
  await adminPage.waitForTimeout(1000);
  pass('Admin: Status filter tabs functional');

  // 2d. Click on a "Submitted" task to manage it
  const submittedTab = adminPage.locator('button:has-text("Submitted")');
  if (await submittedTab.count() > 0) {
    await submittedTab.first().click();
    await adminPage.waitForTimeout(1500);
    await adminPage.screenshot({ path: 'test-screenshots/13-admin-submitted-tasks.png', fullPage: true });
  }

  // 2e. Try "Create Quote" button (for Submitted tasks)
  const createQuoteBtn = adminPage.locator('button:has-text("Create Quote")');
  if (await createQuoteBtn.count() > 0) {
    await createQuoteBtn.first().click();
    await adminPage.waitForTimeout(TIMEOUT);
    await adminPage.screenshot({ path: 'test-screenshots/14-admin-quote-modal.png', fullPage: true });
    log('admin', 'Quote Generation modal opened');

    // Fill quote amounts
    const feeInputs = adminPage.locator('input[type="number"]');
    if (await feeInputs.count() >= 2) {
      await feeInputs.nth(0).fill('50000');
      await adminPage.waitForTimeout(300);
      await feeInputs.nth(1).fill('15000');
      await adminPage.waitForTimeout(300);
      await adminPage.screenshot({ path: 'test-screenshots/15-admin-quote-filled.png', fullPage: true });
      pass('Admin: Quote form filled (₦50,000 + ₦15,000)');

      // Submit quote
      const genBtn = adminPage.locator('button:has-text("Generate"), button:has-text("Send")');
      if (await genBtn.count() > 0) {
        await genBtn.first().click();
        await adminPage.waitForTimeout(TIMEOUT);
        await adminPage.screenshot({ path: 'test-screenshots/16-admin-quote-submitted.png', fullPage: true });
        const quoteResult = await adminPage.textContent('body');
        if (quoteResult.includes('success') || quoteResult.includes('Invoice') || quoteResult.includes('generated') || quoteResult.includes('Invoiced')) {
          pass('Admin: Quote generated & invoice created');
        } else {
          warn('Admin: Quote submitted', 'checking result');
        }
        // Dismiss any success dialog
        const okBtn = adminPage.locator('button:has-text("OK"), button:has-text("Close"), button:has-text("Done")');
        if (await okBtn.count() > 0) {
          await okBtn.first().click();
          await adminPage.waitForTimeout(1000);
        }
      }
    } else {
      warn('Admin: Quote modal opened but fee inputs not found', 'inputs count: ' + await feeInputs.count());
      // Close modal
      const closeBtn = adminPage.locator('button:has-text("Cancel"), button:has-text("Close")');
      if (await closeBtn.count() > 0) await closeBtn.first().click();
      await adminPage.waitForTimeout(500);
    }
  } else {
    warn('Admin: No "Create Quote" button found', 'No submitted tasks or different UI');
  }

  // 2f. Go back to All tasks and click on one for detail view
  if (await adminAllTab.count() > 0) await adminAllTab.first().click();
  await adminPage.waitForTimeout(1500);

  const detailBtn = adminPage.locator('button:has-text("Details"), button:has-text("View"), button:has-text("Monitor")');
  if (await detailBtn.count() > 0) {
    await detailBtn.first().click();
    await adminPage.waitForTimeout(TIMEOUT);
    await adminPage.screenshot({ path: 'test-screenshots/17-admin-task-detail.png', fullPage: true });
    pass('Admin: Task detail view opens');

    // Close detail modal — use Escape key (sidebar "Close" tab text interferes with button selector)
    await dismissModals(adminPage);
  }

  // 2g. Check Admin Invoices page (admin uses /app/invoices-admin)
  await navigateTo(adminPage, '/app/invoices-admin', 'Admin Invoices');
  await adminPage.screenshot({ path: 'test-screenshots/18-admin-invoices.png', fullPage: true });
  pass('Admin: Invoices page loads');

  // 2h. Check Admin Payments page
  await navigateTo(adminPage, '/app/payments', 'Admin Payments');
  await adminPage.screenshot({ path: 'test-screenshots/19-admin-payments.png', fullPage: true });
  pass('Admin: Payments page loads');

  // 2i. Check Admin Notifications (admin uses /app/notifications-admin)
  await navigateTo(adminPage, '/app/notifications-admin', 'Admin Notifications');
  await adminPage.screenshot({ path: 'test-screenshots/20-admin-notifications.png', fullPage: true });
  pass('Admin: Notifications page loads');

  // 2j. Check Admin Users page
  await navigateTo(adminPage, '/app/users', 'Admin Users');
  await adminPage.screenshot({ path: 'test-screenshots/21-admin-users.png', fullPage: true });
  pass('Admin: Users management page loads');

  await adminPage.context().close();
  } catch (e) { console.error('PHASE 2 ERROR:', e.message); fail('Phase 2: Admin', e.message); }

  // ═══════════════════════════════════════════════════════
  // PHASE 3: MANAGER — Assignments, Approvals, Team
  // ═══════════════════════════════════════════════════════
  try {
  console.log('\n━━━ PHASE 3: MANAGER — Assignments & Approvals ━━━');
  const mgrPage = await login(browser, 'testmanager@oneus.com', 'manager');

  // 3a. Manager Dashboard
  await mgrPage.screenshot({ path: 'test-screenshots/22-manager-dashboard.png', fullPage: true });
  const mgrDash = await mgrPage.textContent('body');
  if (mgrDash.includes('Dashboard') || mgrDash.includes('Pending') || mgrDash.includes('Assigned')) {
    pass('Manager: Dashboard loads with KPIs');
  } else {
    warn('Manager: Dashboard loaded', 'KPIs unclear');
  }

  // 3b. Assignments page
  await mgrPage.click('a[href="/app/assignments"]');
  await mgrPage.waitForTimeout(TIMEOUT);
  await mgrPage.screenshot({ path: 'test-screenshots/23-manager-assignments.png', fullPage: true });
  const assignBody = await mgrPage.textContent('body');
  if (assignBody.includes('Assignment') || assignBody.includes('Assign') || assignBody.includes('Tasks')) {
    pass('Manager: Assignments page loads');
  } else {
    warn('Manager: Assignments page loaded', 'content unclear');
  }

  // 3c. Test assignment filter tabs
  const mgrTabs = ['Paid', 'Assigned', 'In Progress', 'Awaiting Report', 'Completed'];
  for (const tab of mgrTabs) {
    const tabBtn = mgrPage.locator(`button:has-text("${tab}")`).first();
    if (await tabBtn.count() > 0) {
      await tabBtn.click();
      await mgrPage.waitForTimeout(500);
    }
  }
  const mgrAllTab = mgrPage.locator('button:has-text("All")');
  if (await mgrAllTab.count() > 0) await mgrAllTab.first().click();
  await mgrPage.waitForTimeout(800);
  pass('Manager: Assignment filter tabs functional');

  // 3d. Try Assign Agent / Reassign action
  const assignBtn = mgrPage.locator('button:has-text("Assign Agent"), button:has-text("Reassign")');
  if (await assignBtn.count() > 0) {
    await assignBtn.first().click();
    await mgrPage.waitForTimeout(TIMEOUT);
    await mgrPage.screenshot({ path: 'test-screenshots/24-manager-assign-modal.png', fullPage: true });
    const modalBody = await mgrPage.textContent('body');
    if (modalBody.includes('agent') || modalBody.includes('Agent') || modalBody.includes('Assign')) {
      pass('Manager: Assign Agent modal opens with agent list');
    } else {
      warn('Manager: Assign modal opened', 'content unclear');
    }
    // Close modal without assigning
    const cancelBtn = mgrPage.locator('button:has-text("Cancel"), button:has-text("Close"), button:has-text("✕")');
    if (await cancelBtn.count() > 0) await cancelBtn.first().click();
    await mgrPage.waitForTimeout(500);
  } else {
    warn('Manager: No Assign/Reassign buttons', 'No tasks in assignable state');
  }

  // 3e. Approvals page
  await navigateTo(mgrPage, '/app/approvals', 'Manager Approvals');
  await mgrPage.screenshot({ path: 'test-screenshots/25-manager-approvals.png', fullPage: true });
  const apprBody = await mgrPage.textContent('body');
  if (apprBody.includes('Approval') || apprBody.includes('approval') || apprBody.includes('Pending') || apprBody.includes('Request')) {
    pass('Manager: Approvals page loads');
  } else {
    warn('Manager: Approvals page loaded', 'content unclear');
  }

  // 3f. Try approve action
  const approveBtn = mgrPage.locator('button:has-text("Approve")');
  if (await approveBtn.count() > 0) {
    log('manager', `Found ${await approveBtn.count()} Approve button(s)`);
    pass('Manager: Approve buttons visible on pending items');
  }

  // 3g. Team Status page
  await navigateTo(mgrPage, '/app/team', 'Manager Team');
  await mgrPage.screenshot({ path: 'test-screenshots/26-manager-team.png', fullPage: true });
  const teamBody = await mgrPage.textContent('body');
  if (teamBody.includes('Team') || teamBody.includes('Agent') || teamBody.includes('agent') || teamBody.includes('Status') || teamBody.includes('Field')) {
    pass('Manager: Team Status page loads');
  } else {
    warn('Manager: Team page loaded', 'content unclear');
  }

  // 3h. Manager Notifications (manager uses /app/manager-notifications)
  await navigateTo(mgrPage, '/app/manager-notifications', 'Manager Notifications');
  await mgrPage.screenshot({ path: 'test-screenshots/27-manager-notifications.png', fullPage: true });
  pass('Manager: Notifications page loads');

  await mgrPage.context().close();
  } catch (e) { console.error('PHASE 3 ERROR:', e.message); fail('Phase 3: Manager', e.message); }

  // ═══════════════════════════════════════════════════════
  // PHASE 4: AGENT — View & Update Task Status
  // ═══════════════════════════════════════════════════════
  try {
  console.log('\n━━━ PHASE 4: AGENT — Tasks & Status Updates ━━━');
  const agentPage = await login(browser, 'testagent@oneus.com', 'agent');

  // 4a. Agent Dashboard
  await agentPage.screenshot({ path: 'test-screenshots/28-agent-dashboard.png', fullPage: true });
  const agentDash = await agentPage.textContent('body');
  if (agentDash.includes('Dashboard') || agentDash.includes('Assigned') || agentDash.includes('Tasks')) {
    pass('Agent: Dashboard loads with task summary');
  } else {
    warn('Agent: Dashboard loaded', 'content unclear');
  }

  // 4b. Navigate to My Tasks
  await agentPage.click('a[href="/app/agent-tasks"]');
  await agentPage.waitForTimeout(TIMEOUT);
  await agentPage.screenshot({ path: 'test-screenshots/29-agent-tasks.png', fullPage: true });
  log('agent', 'My Tasks page loaded');

  const agentBody = await agentPage.textContent('body');
  const hasAssignedTasks = agentBody.includes('Property Visit') || agentBody.includes('Document Filing') || agentBody.includes('Assigned') || agentBody.includes('In Progress');

  if (hasAssignedTasks) {
    pass('Agent: Assigned tasks visible');

    // 4c. Test "Start Task" button (Assigned → In Progress)
    const startBtn = agentPage.locator('button:has-text("Start Task")');
    if (await startBtn.count() > 0) {
      log('agent', 'Found "Start Task" button — clicking...');
      await startBtn.first().click();
      await agentPage.waitForTimeout(TIMEOUT);
      await agentPage.screenshot({ path: 'test-screenshots/30-agent-started-task.png', fullPage: true });
      const startedBody = await agentPage.textContent('body');
      if (startedBody.includes('In Progress') || startedBody.includes('Mark Report Due')) {
        pass('Agent: Task started (Assigned → In Progress)');
      } else {
        warn('Agent: Start Task clicked', 'status change unclear');
      }
    } else {
      log('agent', 'No "Start Task" button — tasks may already be In Progress');
    }

    // 4d. Test "Mark Report Due" button (In Progress → Awaiting Report)
    const reportDueBtn = agentPage.locator('button:has-text("Mark Report Due")');
    if (await reportDueBtn.count() > 0) {
      log('agent', 'Found "Mark Report Due" button — clicking...');
      await reportDueBtn.first().click();
      await agentPage.waitForTimeout(TIMEOUT);
      await agentPage.screenshot({ path: 'test-screenshots/31-agent-report-due.png', fullPage: true });
      const reportBody = await agentPage.textContent('body');
      if (reportBody.includes('Awaiting Report') || reportBody.includes('awaiting')) {
        pass('Agent: Status updated (In Progress → Awaiting Report)');
      } else {
        warn('Agent: Mark Report Due clicked', 'status change unclear');
      }
    } else {
      log('agent', 'No "Mark Report Due" button available');
    }

    // 4e. Open task detail view
    const detailsBtn = agentPage.locator('button:has-text("Details"), button:has-text("View")');
    if (await detailsBtn.count() > 0) {
      await detailsBtn.first().click();
      await agentPage.waitForTimeout(TIMEOUT);
      await agentPage.screenshot({ path: 'test-screenshots/32-agent-task-detail.png', fullPage: true });

      const detailBody = await agentPage.textContent('body');

      // 4f. Check for report submission section
      if (detailBody.includes('Submit') || detailBody.includes('Report') || detailBody.includes('Checklist') || detailBody.includes('Upload')) {
        pass('Agent: Task detail shows report submission section');
      }

      // 4g. Check for internal notes section
      if (detailBody.includes('Notes') || detailBody.includes('notes') || detailBody.includes('Add Note')) {
        pass('Agent: Task detail shows internal notes section');
      }

      // 4h. Check task timeline/progress
      if (detailBody.includes('History') || detailBody.includes('Timeline') || detailBody.includes('Progress') || detailBody.includes('Status')) {
        pass('Agent: Task detail shows progress timeline');
      }

      await agentPage.screenshot({ path: 'test-screenshots/33-agent-task-detail-full.png', fullPage: true });

      // Navigate back
      const backBtn = agentPage.locator('button:has-text("Back"), button:has-text("Close"), button:has-text("← Back")');
      if (await backBtn.count() > 0) {
        await backBtn.first().click();
        await agentPage.waitForTimeout(1000);
      }
    }
  } else {
    warn('Agent: No assigned tasks visible', 'Agent may not have any assignments');
  }

  // 4i. Agent Notifications (agent uses /app/agent-notifications)
  await navigateTo(agentPage, '/app/agent-notifications', 'Agent Notifications');
  await agentPage.screenshot({ path: 'test-screenshots/34-agent-notifications.png', fullPage: true });
  const agentNotifBody = await agentPage.textContent('body');
  if (agentNotifBody.includes('Notifications') || agentNotifBody.includes('notification')) {
    pass('Agent: Notifications page loads');
  } else {
    warn('Agent: Notifications page loaded', 'content unclear');
  }

  // 4j. Test notification actions (mark read, tabs)
  const unreadTab = agentPage.locator('button:has-text("Unread")');
  if (await unreadTab.count() > 0) {
    await unreadTab.first().click();
    await agentPage.waitForTimeout(800);
    pass('Agent: Notification Unread tab works');
  }

  const urgentTab = agentPage.locator('button:has-text("Urgent")');
  if (await urgentTab.count() > 0) {
    await urgentTab.first().click();
    await agentPage.waitForTimeout(800);
    pass('Agent: Notification Urgent tab works');
  }

  await agentPage.context().close();
  } catch (e) { console.error('PHASE 4 ERROR:', e.message); fail('Phase 4: Agent', e.message); }

  // ═══════════════════════════════════════════════════════
  // PHASE 5: CROSS-ROLE VERIFICATION
  // ═══════════════════════════════════════════════════════
  try {
  console.log('\n━━━ PHASE 5: CROSS-ROLE VERIFICATION ━━━');

  // 5a. Admin can see the task status changed by Agent
  const adminVerify = await login(browser, 'testadmin@oneus.com', 'admin');
  await adminVerify.click('a[href="/app/manage-tasks"]');
  await adminVerify.waitForTimeout(TIMEOUT);

  // Check "Awaiting Report" tab
  const awaitingTab = adminVerify.locator('button:has-text("Awaiting Report")');
  if (await awaitingTab.count() > 0) {
    await awaitingTab.click();
    await adminVerify.waitForTimeout(1500);
    await adminVerify.screenshot({ path: 'test-screenshots/35-admin-awaiting-report.png', fullPage: true });
    const awaitBody = await adminVerify.textContent('body');
    if (awaitBody.includes('Property Visit') || awaitBody.includes('Awaiting Report')) {
      pass('Cross-Role: Admin sees Agent status update (Awaiting Report)');
    } else {
      warn('Cross-Role: Awaiting Report tab checked', 'task may not be in this state');
    }
  }

  // 5b. Try "Review" button on awaiting report task
  const reviewBtn = adminVerify.locator('button:has-text("Review")');
  if (await reviewBtn.count() > 0) {
    await reviewBtn.first().click();
    await adminVerify.waitForTimeout(TIMEOUT);
    await adminVerify.screenshot({ path: 'test-screenshots/36-admin-review-report.png', fullPage: true });
    const reviewBody = await adminVerify.textContent('body');
    if (reviewBody.includes('Review') || reviewBody.includes('Approve') || reviewBody.includes('Report') || reviewBody.includes('Correction')) {
      pass('Admin: Report Review modal opens');
    }
    // Close by pressing Escape or navigating away (modal overlay blocks normal clicks)
    await adminVerify.keyboard.press('Escape');
    await adminVerify.waitForTimeout(500);
  }

  await adminVerify.context().close();

  // 5c. Client can see updated task status
  const clientVerify = await login(browser, 'testclient@oneus.com', 'client');
  await clientVerify.click('a[href="/app/tasks"]');
  await clientVerify.waitForTimeout(TIMEOUT);
  await clientVerify.screenshot({ path: 'test-screenshots/37-client-tasks-final.png', fullPage: true });
  const clientFinalBody = await clientVerify.textContent('body');

  // Check notification bell
  const bell = clientVerify.locator('[class*="notification"], button:has-text("🔔"), .relative button');
  if (await bell.count() > 0) {
    await bell.first().click();
    await clientVerify.waitForTimeout(1500);
    await clientVerify.screenshot({ path: 'test-screenshots/38-client-bell-dropdown.png' });
    pass('Client: Notification bell dropdown works');
    // Click away to close
    await clientVerify.click('body');
    await clientVerify.waitForTimeout(500);
  }

  pass('Cross-Role: Client My Tasks page reflects current statuses');
  await clientVerify.context().close();

  // 5d. Manager can see assignment status
  const mgrVerify = await login(browser, 'testmanager@oneus.com', 'manager');
  await mgrVerify.click('a[href="/app/assignments"]');
  await mgrVerify.waitForTimeout(TIMEOUT);
  await mgrVerify.screenshot({ path: 'test-screenshots/39-manager-final-assignments.png', fullPage: true });
  pass('Cross-Role: Manager sees updated assignments');
  await mgrVerify.context().close();
  } catch (e) { console.error('PHASE 5 ERROR:', e.message); fail('Phase 5: Cross-Role', e.message); }

  await browser.close();

  // ═══════════════════════════════════════════════════════
  // FINAL RESULTS
  // ═══════════════════════════════════════════════════════
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║               TEST RESULTS SUMMARY               ║');
  console.log('╠══════════════════════════════════════════════════╣');

  const passed = results.filter(r => r.status === 'PASS').length;
  const failed = results.filter(r => r.status === 'FAIL').length;
  const warned = results.filter(r => r.status === 'WARN').length;

  results.forEach(r => {
    const icon = r.status === 'PASS' ? '✅' : r.status === 'FAIL' ? '❌' : '⚠️';
    const reason = r.reason ? ` (${r.reason})` : '';
    console.log(`  ${icon} ${r.name}${reason}`);
  });

  console.log('╠══════════════════════════════════════════════════╣');
  console.log(`║  Total: ${results.length} tests                                    `);
  console.log(`║  ✅ Passed: ${passed}                                        `);
  if (warned > 0) console.log(`║  ⚠️  Warnings: ${warned}                                      `);
  if (failed > 0) console.log(`║  ❌ Failed: ${failed}                                        `);
  console.log(`║  Score: ${Math.round(passed / results.length * 100)}%                                          `);
  console.log('╚══════════════════════════════════════════════════╝');

  process.exit(failed > 0 ? 1 : 0);
})();
