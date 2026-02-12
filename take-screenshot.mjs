import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.setViewportSize({ width: 1366, height: 768 });

// Go to login
await page.goto('http://localhost:3002/login', { waitUntil: 'networkidle' });

// Fill login form
await page.fill('input[type="email"]', 'naveen@stallioni.com');
await page.fill('input[type="password"]', 'Naveen@123');
await page.click('button >> text=Sign In');

// Wait for navigation
try {
  await page.waitForURL('**/app/**', { timeout: 10000 });
  console.log('Login successful');
} catch (e) {
  console.log('Login failed, taking screenshot anyway');
  await page.screenshot({ path: 'screenshot-users-list.png' });
  await browser.close();
  process.exit(1);
}

// Navigate to users page
await page.goto('http://localhost:3002/app/users', { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);
await page.screenshot({ path: 'screenshot-users-list.png' });
console.log('Screenshot saved');
await browser.close();
