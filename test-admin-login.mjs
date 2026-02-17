import { chromium } from "playwright";

const BASE = "http://localhost:3000";

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  console.log("Navigating to login...");
  await page.goto(`${BASE}/login`);
  await page.waitForTimeout(2000);

  await page.screenshot({ path: 'test-screenshots/admin-debug-01-login.png', fullPage: true });

  console.log("Filling admin credentials...");
  await page.fill('input[type="email"]', 'admin@oneusglobal.com');
  await page.fill('input[type="password"]', 'Admin@12345');

  await page.screenshot({ path: 'test-screenshots/admin-debug-02-filled.png', fullPage: true });

  console.log("Clicking submit...");
  await page.click('button[type="submit"]');
  await page.waitForTimeout(6000);

  const url = page.url();
  console.log("URL after login:", url);

  const bodyText = await page.textContent('body');

  // Check for error messages
  const hasError = bodyText.includes('Invalid') || bodyText.includes('error') || bodyText.includes('incorrect') || bodyText.includes('failed');
  if (hasError) {
    console.log("Login error detected on page");
  }

  // Check if still on login page
  if (url.includes('/login')) {
    console.log("Still on login page - login failed");
    // Look for any error message
    const errorEls = await page.$$('.text-red-500, .text-red-600, .text-red-400, [role="alert"]');
    for (const el of errorEls) {
      const txt = await el.textContent();
      console.log("Error element:", txt);
    }
  } else {
    console.log("Login succeeded! Redirected to:", url);
    const sidebar = await page.textContent('aside');
    console.log("Sidebar contains Role Management:", sidebar.includes('Role Management'));
  }

  await page.screenshot({ path: 'test-screenshots/admin-debug-03-result.png', fullPage: true });

  await browser.close();
})();
