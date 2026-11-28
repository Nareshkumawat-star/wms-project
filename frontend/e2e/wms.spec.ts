import { test, expect } from "@playwright/test";

const adminUser = {
  username: process.env.EVAL_ADMIN_USERNAME || "admin",
  password: process.env.EVAL_ADMIN_PASSWORD || "Admin@12345",
};

const auditorUser = {
  username: process.env.EVAL_AUDITOR_USERNAME || "auditor",
  password: process.env.EVAL_AUDITOR_PASSWORD || "Auditor@12345",
};

const technicianUser = {
  username: process.env.EVAL_TECHNICIAN_USERNAME || "technician",
  password: process.env.EVAL_TECHNICIAN_PASSWORD || "Tech@12345",
};

async function loginAs(page: any, user: { username: string; password: string }) {
  await page.goto("/login");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/login");
  await page.locator("#username").fill(user.username);
  await page.locator("#password").fill(user.password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page).toHaveURL("/");
}

test.describe("Warehouse Management System E2E Suite", () => {
  test("1. Health readiness and login flow", async ({ page }) => {
    await loginAs(page, technicianUser);
    await expect(page.locator("aside").getByText(/northwind wms/i)).toBeVisible();
  });

  test("2. Role-based access control enforcement", async ({ page }) => {
    // Technician login
    await loginAs(page, technicianUser);

    // Technician cannot access Auditor Dashboard or User Management
    await page.goto("/auditor");
    await expect(page.getByText(/access restricted/i)).toBeVisible();

    await page.goto("/users");
    await expect(page.getByText(/access restricted/i)).toBeVisible();

    // Auditor login
    await loginAs(page, auditorUser);

    // Auditor can view Auditor Dashboard but not User Management
    await page.goto("/auditor");
    await expect(page.getByRole("heading", { name: "Auditor dashboard", exact: true })).toBeVisible();

    await page.goto("/users");
    await expect(page.getByText(/access restricted/i)).toBeVisible();
  });

  test("3. Warehouse Map layout & A1 transfer point", async ({ page }) => {
    await loginAs(page, technicianUser);

    await page.goto("/warehouse");
    await expect(page.getByRole("heading", { name: "Warehouse floor map", exact: true })).toBeVisible();

    // Verify A1 transfer point badge & cell are present
    await expect(page.getByText("A1 transfer point", { exact: true })).toBeVisible();
    await expect(page.getByText("A1", { exact: true })).toBeVisible();
  });

  test("4. Pallet lifecycle: Register, Load into bay, and Unload", async ({ page }) => {
    const timestamp = Date.now().toString().slice(-4);
    const palletNum = `PLT-E2E-${timestamp}`;

    await loginAs(page, technicianUser);

    await page.goto("/pallets");
    await expect(page.getByRole("heading", { name: "Pallet management", exact: true })).toBeVisible();

    // Click Register pallet
    await page.getByRole("button", { name: /register pallet/i }).click();
    await expect(page.getByRole("heading", { name: /register pallet/i })).toBeVisible();

    // Fill form using explicit IDs
    await page.locator("#pallet_number").fill(palletNum);
    await page.locator("#barcode").fill(`89012345${timestamp}`);
    await page.locator("#product_name").fill("E2E Test Widget");
    await page.locator("#quantity").fill("45");

    await page.getByRole("button", { name: /register pallet/i }).last().click();

    // Verify pallet appears in list
    await expect(page.getByText(palletNum)).toBeVisible();

    // Find the row with palletNum and click Load
    const row = page.locator("tr", { hasText: palletNum });
    await row.getByRole("button", { name: /load/i }).click();

    // In load modal, select a bay
    await expect(page.getByText(new RegExp(`load ${palletNum}`, "i"))).toBeVisible();
    await page.getByRole("combobox").click();
    // Choose the first available free bay option
    const firstOption = page.locator('[role="option"]:not([data-disabled])').first();
    await firstOption.click();

    // Click "Load pallet" in the modal
    await page.locator("div[role='dialog']").getByRole("button", { name: /^load pallet$/i }).click();

    // Verify pallet status changed to Loaded
    await expect(row.getByText(/loaded/i)).toBeVisible();

    // Now unload the pallet
    await row.getByRole("button", { name: /unload/i }).click();
    await expect(page.getByText(/unload pallet\?/i)).toBeVisible();
    await page.locator("div[role='dialog']").getByRole("button", { name: /^unload pallet$/i }).click();

    // Verify pallet status changed to Released / Unloaded
    await expect(row.getByText(/unloaded/i)).toBeVisible();
  });

  test("5. Shuttle Status and Auditor Dashboard verification", async ({ page }) => {
    await loginAs(page, auditorUser);

    // Check Shuttle status page
    await page.goto("/shuttle");
    await expect(page.getByRole("heading", { name: "Shuttle fleet", exact: true })).toBeVisible();
    await expect(page.getByText("SHT-01")).toBeVisible();

    // Check Auditor dashboard
    await page.goto("/auditor");
    await expect(page.getByRole("heading", { name: "Auditor dashboard", exact: true })).toBeVisible();
    await expect(page.getByText(/seven-day occupancy history/i)).toBeVisible();
  });
});
