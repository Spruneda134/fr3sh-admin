import { test, expect } from "@playwright/test";

test("root redirects to dashboard in demo mode", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
});

test("renders dashboard in demo mode", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByText("DEMO", { exact: true }).first()).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("dashboard.png"), fullPage: true, caret: "initial" });
});

for (const route of [
  "health","metrics","publishing","published","reports","incidents","notifications",
  "data-integrity","controls","billing","audit","settings",
]) {
  test(`renders /dashboard/${route} in demo mode`, async ({ page }) => {
    await page.goto(`/dashboard/${route}`);
    await expect(page.getByText("DEMO", { exact:true }).first()).toBeVisible();
    await expect(page.locator("main")).toBeVisible();
    await page.screenshot({ path: test.info().outputPath("dashboard.png"), fullPage:true, caret:"initial" });
  });
}
