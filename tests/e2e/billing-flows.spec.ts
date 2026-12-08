import { expect, test } from "@playwright/test";

test.describe("Greenfield Academy Billing — real user flows", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.clear());
    await page.goto("/");
  });

  test("Admin: dashboard KPIs, term switch, navigation, and theme toggle", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText("Total billed")).toBeVisible();
    await expect(page.getByText("Collection rate")).toBeVisible();

    // Switch term via shadcn Select
    await page.getByRole("combobox", { name: "Select term" }).click();
    await page.getByRole("option", { name: "Term 1" }).click();
    await expect(page.getByText("Billing performance for Term 1")).toBeVisible();

    // Navigate to Invoices
    await page.getByRole("button", { name: "Invoices", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Invoices", exact: true })).toBeVisible();

    // Toggle theme
    const html = page.locator("html");
    const wasDark = await html.evaluate((el) => el.classList.contains("dark"));
    await page.getByRole("button", { name: "Toggle theme" }).click();
    const isDarkAfter = await html.evaluate((el) => el.classList.contains("dark"));
    expect(isDarkAfter).toBe(!wasDark);
  });

  test("Cashier: sign in, view collections, and navigate to students", async ({ page }) => {
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();

    await page.getByRole("button", { name: "Cashier" }).click();
    await page.getByRole("button", { name: /Sign in/i }).click();

    await expect(page.getByText("My collections")).toBeVisible();
    await expect(page.getByText("All cashiers")).toBeVisible();

    await page.getByRole("button", { name: "Find a student" }).click();
    await expect(page.getByRole("heading", { name: "Students" })).toBeVisible();
  });

  test("Student: sign in, view balance due, and complete simulated card checkout", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByRole("button", { name: "Student" }).click();
    await page.getByRole("button", { name: /Sign in/i }).click();

    await expect(page.getByText("Balance due")).toBeVisible();
    const payNow = page.getByRole("button", { name: /Pay now/i });
    await expect(payNow).toBeEnabled();
    await payNow.click();

    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByText("Complete payment")).toBeVisible();
  });

  test("Responsive viewports (375, 768, 1366, 1920) render with zero console errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    for (const width of [375, 768, 1366, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible({
        timeout: 15_000,
      });
    }
    expect(errors).toEqual([]);
  });
});
