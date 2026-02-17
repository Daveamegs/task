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

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // Login as manager
  await page.goto(`${BASE}/login`);
  await page.waitForTimeout(2000);
  await page.fill('input[type="email"]', 'testmanager@oneus.com');
  await page.fill('input[type="password"]', 'Test@12345');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(4000);

  console.log("\n=== MANAGER FIX VERIFICATION ===\n");

  // Test 1: Dashboard (landing page after login = /app)
  console.log("1. Testing Dashboard...");
  await navigateTo(page, "/app", "Dashboard");
  await page.waitForTimeout(2000);

  const dashTitle = await page.textContent('h1');
  console.log(`   Dashboard title: ${dashTitle}`);

  // Check stat cards
  const statCards = await page.$$('.text-3xl.font-black');
  for (const card of statCards) {
    const val = await card.textContent();
    console.log(`   Stat value: ${val}`);
  }

  // Check agent count text
  const bodyText = await page.textContent('body');
  const agentMatch = bodyText.match(/Overseeing (\d+) agents/);
  if (agentMatch) console.log(`   Agents: ${agentMatch[1]}`);

  await page.screenshot({ path: 'test-screenshots/manager-dashboard-fixed.png', fullPage: true });
  console.log("   Screenshot: manager-dashboard-fixed.png");

  // Test 2: Team Status
  console.log("\n2. Testing Team Status...");
  await navigateTo(page, "/app/team", "Team Status");
  await page.waitForTimeout(2000);

  const teamTitle = await page.textContent('h1');
  console.log(`   Title: ${teamTitle}`);

  const hasNoTeam = (await page.textContent('body')).includes('No team members found');
  console.log(`   'No team members found': ${hasNoTeam}`);

  // Check AdminStatsCard values
  const statsCards = await page.$$eval('.bg-white', els => {
    return els.map(el => el.textContent).filter(t => t && (t.includes('Team Size') || t.includes('Available') || t.includes('Active Tasks') || t.includes('Completed')));
  });
  statsCards.forEach(s => console.log(`   ${s.trim().replace(/\s+/g, ' ')}`));

  await page.screenshot({ path: 'test-screenshots/manager-team-fixed.png', fullPage: true });
  console.log("   Screenshot: manager-team-fixed.png");

  // Test 3: Approvals
  console.log("\n3. Testing Approvals...");
  await navigateTo(page, "/app/approvals", "Approvals");
  await page.waitForTimeout(2000);

  const appTitle = await page.textContent('h1');
  console.log(`   Title: ${appTitle}`);

  await page.screenshot({ path: 'test-screenshots/manager-approvals-fixed.png', fullPage: true });
  console.log("   Screenshot: manager-approvals-fixed.png");

  // Test 4: Assignments (regression check)
  console.log("\n4. Testing Assignments (regression)...");
  await navigateTo(page, "/app/assignments", "Assignments");
  await page.waitForTimeout(2000);

  const assignTitle = await page.textContent('h1');
  console.log(`   Title: ${assignTitle}`);

  const rows = await page.$$('tbody tr');
  console.log(`   Task rows: ${rows.length}`);

  await page.screenshot({ path: 'test-screenshots/manager-assignments-fixed.png', fullPage: true });
  console.log("   Screenshot: manager-assignments-fixed.png");

  console.log("\n=== VERIFICATION COMPLETE ===\n");

  await browser.close();
})();
