import { chromium } from "playwright";

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });

  // 1. Load landing page and click Login
  console.log("1. Loading landing page...");
  await page.goto("http://localhost:3002", { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  await page.locator('text=Login').first().click();
  await page.waitForTimeout(3000);
  console.log("2. URL:", page.url());

  // 3. Fill login form
  const inputs = await page.locator("input").all();
  console.log("3. Found", inputs.length, "inputs");
  if (inputs.length >= 2) {
    await inputs[0].fill("naveen@stallioni.com");
    await inputs[1].fill("Stl@A662");
    // Click submit
    const btn = page.locator('button:has-text("Sign In"), button:has-text("Login"), button:has-text("Log in"), button[type="submit"]').first();
    await btn.click();
    console.log("4. Submitted login");
    await page.waitForTimeout(4000);
  }

  console.log("5. URL after login:", page.url());

  // Navigate to User Management
  const userLink = page.locator('a:has-text("User Management"), a:has-text("User")').first();
  if (await userLink.isVisible({ timeout: 3000 }).catch(() => false)) {
    await userLink.click();
    await page.waitForTimeout(3000);
    console.log("6. Clicked User Management");
  }

  console.log("7. URL:", page.url());

  // Screenshot
  await page.screenshot({ path: "E:\\xmapp\\htdocs\\oneus-global-services-update\\screenshot-users.png", fullPage: true });

  // Check content
  const body = await page.textContent("body");
  const names = ["System Admin", "Adebayo Johnson", "Fatima Bello", "Emeka Nwankwo", "Aisha Mohammed", "Oluwaseun Adeyemi", "Chidi Okafor", "Grace Eze"];
  console.log("\n8. Users visible:");
  for (const n of names) console.log(`   ${n}: ${body.includes(n) ? "YES" : "NO"}`);

  console.log("\n9. Role tabs:");
  for (const t of ["All Users", "Customers", "Agents", "Managers", "Admins"])
    console.log(`   ${t}: ${body.includes(t) ? "YES" : "NO"}`);

  const rows = await page.locator("tbody tr").count();
  console.log("\n10. Table rows:", rows);
  console.log("11. Errors:", errors.length ? errors.slice(0,3).join("; ") : "none");

  await browser.close();
})();
