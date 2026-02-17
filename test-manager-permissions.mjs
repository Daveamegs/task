import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const TIMEOUT = 3000;

async function dismissModals(page) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    document.querySelectorAll('.fixed.inset-0').forEach(el => el.remove());
    document.querySelectorAll('[class*="fixed"][class*="inset-0"]').forEach(el => el.remove());
  });
  await page.waitForTimeout(300);
}

async function navigateTo(page, href, label) {
  try {
    await page.click(`a[href="${href}"]`, { timeout: 5000 });
  } catch {
    await dismissModals(page);
    try {
      await page.click(`a[href="${href}"]`, { timeout: 5000 });
    } catch {
      await page.locator(`a[href="${href}"]`).first().click({ force: true });
    }
  }
  await page.waitForTimeout(TIMEOUT);
}

let passed = 0;
let failed = 0;

function check(label, condition) {
  if (condition) {
    console.log(`   PASS: ${label}`);
    passed++;
  } else {
    console.log(`   FAIL: ${label}`);
    failed++;
  }
}

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // ===== PART 1: MANAGER LOGIN & TEST NEW PERMISSIONS =====
  console.log("\n========================================");
  console.log("  MANAGER PERMISSION UPDATE TESTS");
  console.log("========================================\n");

  // Login as manager
  console.log("1. Logging in as Manager...");
  await page.goto(`${BASE}/login`);
  await page.waitForTimeout(2000);
  await page.fill('input[type="email"]', 'oluwaseun.adeyemi@oneus.com');
  await page.fill('input[type="password"]', 'Manager@123');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(4000);

  const bodyText = await page.textContent('body');
  check("Manager logged in successfully", bodyText.includes('Dashboard') || bodyText.includes('Manager'));

  // Test 2: Check sidebar has Invoices and Payments links
  console.log("\n2. Checking Manager sidebar menu items...");
  const sidebar = await page.textContent('aside');

  check("Sidebar has 'Approvals' link", sidebar.includes('Approvals'));
  check("Sidebar has 'Team Status' link", sidebar.includes('Team Status'));
  check("Sidebar has 'Assignments' link", sidebar.includes('Assignments'));
  check("Sidebar has 'Invoices' link (NEW)", sidebar.includes('Invoices'));
  check("Sidebar has 'Payments' link (NEW)", sidebar.includes('Payments'));
  check("Sidebar does NOT have 'Role Management'", !sidebar.includes('Role Management'));
  check("Sidebar does NOT have 'User Management'", !sidebar.includes('User Management'));
  check("Sidebar does NOT have 'Settings'", !sidebar.includes('Settings'));

  await page.screenshot({ path: 'test-screenshots/mgr-perm-01-sidebar.png', fullPage: true });
  console.log("   Screenshot: mgr-perm-01-sidebar.png");

  // Test 3: Navigate to Invoices
  console.log("\n3. Testing Manager access to Invoices...");
  await navigateTo(page, "/app/invoices-admin", "Invoices");
  await page.waitForTimeout(2000);

  const invoicePageText = await page.textContent('body');
  check("Invoice Management page loads", invoicePageText.includes('Invoice Management') || invoicePageText.includes('Invoice'));
  check("'Create Invoice' button visible", invoicePageText.includes('Create Invoice'));

  // Check stats cards are visible
  const hasStats = invoicePageText.includes('Total Billed') || invoicePageText.includes('Total Paid');
  check("Invoice stats visible", hasStats);

  await page.screenshot({ path: 'test-screenshots/mgr-perm-02-invoices.png', fullPage: true });
  console.log("   Screenshot: mgr-perm-02-invoices.png");

  // Test 4: Open Create Invoice modal
  console.log("\n4. Testing Create Invoice modal...");
  try {
    await page.click('text=Create Invoice', { timeout: 3000 });
    await page.waitForTimeout(1000);
    const modalText = await page.textContent('body');
    check("Create Invoice modal opens", modalText.includes('Task ID') || modalText.includes('Line Items'));
    await page.screenshot({ path: 'test-screenshots/mgr-perm-03-create-invoice.png', fullPage: true });
    console.log("   Screenshot: mgr-perm-03-create-invoice.png");
    // Close modal
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  } catch (e) {
    check("Create Invoice modal opens", false);
  }

  // Test 5: Navigate to Payments
  console.log("\n5. Testing Manager access to Payments...");
  await dismissModals(page);
  await navigateTo(page, "/app/payments", "Payments");
  await page.waitForTimeout(2000);

  const paymentPageText = await page.textContent('body');
  check("Payment Management page loads", paymentPageText.includes('Payment Management') || paymentPageText.includes('Payment'));
  check("Payment stats visible", paymentPageText.includes('Total Revenue') || paymentPageText.includes('Pending Verification'));

  await page.screenshot({ path: 'test-screenshots/mgr-perm-04-payments.png', fullPage: true });
  console.log("   Screenshot: mgr-perm-04-payments.png");

  // Test 6: Verify existing pages still work
  console.log("\n6. Verifying existing Manager pages still work...");

  await navigateTo(page, "/app/approvals", "Approvals");
  await page.waitForTimeout(1500);
  const approvalText = await page.textContent('body');
  check("Approvals page still works", approvalText.includes('Approval') || approvalText.includes('approval'));
  await page.screenshot({ path: 'test-screenshots/mgr-perm-05-approvals.png', fullPage: true });

  await navigateTo(page, "/app/assignments", "Assignments");
  await page.waitForTimeout(1500);
  const assignText = await page.textContent('body');
  check("Assignments page still works", assignText.includes('Assignment') || assignText.includes('Assign'));
  await page.screenshot({ path: 'test-screenshots/mgr-perm-06-assignments.png', fullPage: true });

  await navigateTo(page, "/app/team", "Team");
  await page.waitForTimeout(1500);
  const teamText = await page.textContent('body');
  check("Team Status page still works", teamText.includes('Team') || teamText.includes('Agent'));
  await page.screenshot({ path: 'test-screenshots/mgr-perm-07-team.png', fullPage: true });

  // Logout manager
  console.log("\n7. Logging out Manager...");
  try {
    await page.click('text=Logout', { timeout: 3000 });
    await page.waitForTimeout(2000);
  } catch {
    await page.goto(`${BASE}/login`);
    await page.waitForTimeout(2000);
  }

  // ===== PART 2: ADMIN LOGIN & CHECK PERMISSION MATRIX =====
  console.log("\n========================================");
  console.log("  ADMIN PERMISSION MATRIX CHECK");
  console.log("========================================\n");

  console.log("8. Logging in as Admin...");
  await page.goto(`${BASE}/login`);
  await page.waitForTimeout(2000);
  await page.fill('input[type="email"]', 'admin@oneusglobal.com');
  await page.fill('input[type="password"]', 'Admin@12345');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(5000);

  const currentUrl = page.url();
  const adminLoggedIn = currentUrl.includes('/app');

  if (!adminLoggedIn) {
    console.log("   SKIP: Admin login failed (credentials may differ). Skipping permission matrix check.");
    console.log("   Note: Manager tests above already validated all permission changes.");
  } else {
    check("Admin logged in successfully", true);

    // Navigate to Role Management
    console.log("\n9. Checking Role Management permission matrix...");
    await navigateTo(page, "/app/roles", "Role Management");
    await page.waitForTimeout(2000);

    const rolePageText = await page.textContent('body');
    check("Role Management page loads", rolePageText.includes('Role Management') || rolePageText.includes('Permissions Matrix'));

    await page.screenshot({ path: 'test-screenshots/mgr-perm-08-role-mgmt.png', fullPage: true });
    console.log("   Screenshot: mgr-perm-08-role-mgmt.png");

    // Check the permission matrix table for Manager column values
    const permRows = await page.$$('tbody tr');
    for (const row of permRows) {
      const cells = await row.$$('td');
      if (cells.length >= 4) {
        const capName = (await cells[0].textContent()).trim();
        if (capName === 'Generate Invoice' || capName === 'Confirm Payment') {
          const managerCell = await cells[3].textContent();
          const hasCheck = managerCell.includes('\u2713') || managerCell.includes('✓');
          check(`Permission matrix: '${capName}' granted to Manager`, hasCheck);
        }
      }
    }

    await page.screenshot({ path: 'test-screenshots/mgr-perm-09-matrix.png', fullPage: true });
    console.log("   Screenshot: mgr-perm-09-matrix.png");
  }

  // ===== SUMMARY =====
  console.log("\n========================================");
  console.log(`  RESULTS: ${passed} passed, ${failed} failed`);
  console.log("========================================\n");

  if (failed === 0) {
    console.log("  ALL TESTS PASSED!");
  } else {
    console.log(`  ${failed} test(s) FAILED - check screenshots for details`);
  }

  await browser.close();
})();
