# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard.spec.ts >> renders /dashboard/data-integrity in demo mode
- Location: tests\dashboard.spec.ts:14:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('DEMO', { exact: true }).first()
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('DEMO', { exact: true }).first() with timeout 5000ms
  - waiting for getByText('DEMO', { exact: true }).first()

```

```yaml
- main:
  - img "Fr3sh FC crest"
  - heading "Fr3sh FC Operations" [level=1]
  - paragraph: Administrator sign in
  - text: Email
  - textbox "Email" [required]
  - text: Password
  - textbox "Password" [required]
  - button "Sign in"
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | 
  3  | test("renders dashboard in demo mode", async ({ page }) => {
  4  |   await page.goto("/dashboard");
  5  |   await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  6  |   await expect(page.getByText("DEMO", { exact: true }).first()).toBeVisible();
  7  |   await page.screenshot({ path: test.info().outputPath("dashboard.png"), fullPage: true });
  8  | });
  9  | 
  10 | for (const route of [
  11 |   "health","metrics","publishing","published","reports","incidents","notifications",
  12 |   "data-integrity","controls","billing","audit","settings",
  13 | ]) {
  14 |   test(`renders /dashboard/${route} in demo mode`, async ({ page }) => {
  15 |     await page.goto(`/dashboard/${route}`);
> 16 |     await expect(page.getByText("DEMO", { exact:true }).first()).toBeVisible();
     |                                                                  ^ Error: expect(locator).toBeVisible() failed
  17 |     await expect(page.locator("main")).toBeVisible();
  18 |     await page.screenshot({ path: test.info().outputPath("dashboard.png"), fullPage:true });
  19 |   });
  20 | }
  21 | 
```