import { test, expect } from "@playwright/test";

test("root renders the public club overview", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Fr3sh FC" })).toBeVisible();
  await expect(page.getByText("Win %",{exact:true}).locator("..").getByText("54.2%",{exact:true})).toBeVisible();
  await expect(page.getByText("EA cumulative leaders · archive-based session and weekly awards")).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("public-overview.png"), fullPage:true, caret:"initial" });
});

test("renders dashboard in demo mode", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByText("DEMO", { exact: true }).first()).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("dashboard.png"), fullPage: true, caret: "initial" });
});

test("public navigation is usable across desktop and mobile", async ({ page }, testInfo) => {
  await page.goto("/");
  if (testInfo.project.name === "mobile") {
    const open = page.getByRole("button", { name:"Open navigation" });
    await open.click();
    await expect(page.getByRole("navigation", { name:"Mobile public navigation" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(open).toBeVisible();
    await open.click();
    await page.getByRole("link", { name:"Matches" }).click();
    await expect(page).toHaveURL(/\/matches$/);
  } else {
    await expect(page.getByRole("navigation", { name:"Public navigation" })).toBeVisible();
    await page.getByRole("link", { name:"Matches" }).click();
    await expect(page).toHaveURL(/\/matches$/);
  }
});

test("dashboard navigation behavior across desktop and mobile", async ({ page }, testInfo) => {
  await page.goto("/dashboard");
  if (testInfo.project.name === "mobile") {
    await page.getByRole("button", { name:"Open navigation" }).click();
    await expect(page.getByRole("navigation", { name:"Dashboard navigation" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name:"Open navigation" })).toBeVisible();
    await page.getByRole("button", { name:"Open navigation" }).click();
    await page.getByRole("link", { name:"System Health" }).click();
    await expect(page).toHaveURL(/\/dashboard\/health$/);
  } else {
    await expect(page.getByRole("navigation", { name:"Dashboard navigation" })).toBeVisible();
    await page.getByRole("link", { name:"System Health" }).click();
    await expect(page).toHaveURL(/\/dashboard\/health$/);
  }
});

test("public analytics routes render and capture representative screenshots", async ({ page }, testInfo) => {
  for (const route of ["/", "/matches", "/players/demo-ace", "/leaderboards", "/compare?a=demo-ace&b=demo-nova", "/chemistry"]) {
    await page.goto(route);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.getByText("Loading club analytics…")).toHaveCount(0);
    if (route.startsWith("/players") || route.startsWith("/compare")) {
      const chart = page.locator(".recharts-surface").first();
      await expect(chart).toBeVisible();
      const box = await chart.boundingBox();
      expect(box && box.width > 1 && box.height > 1).toBe(true);
    }
    const name = route === "/" ? "public-overview"
      : route.startsWith("/matches") ? "match-center"
      : route.startsWith("/players") ? "player-profile"
      : route.startsWith("/leaderboards") ? "leaderboards"
      : route.startsWith("/compare") ? "player-comparison"
      : "club-chemistry";
    await page.screenshot({ path:testInfo.outputPath(`${testInfo.project.name}-${name}.png`), fullPage:true, caret:"initial" });
  }
});

test("public player source selectors keep cumulative and archive totals separate", async ({page}) => {
  await page.goto("/players/demo-ace");
  await expect(page.getByText("Appearances",{exact:true}).locator("..").getByText("50",{exact:true})).toBeVisible();
  await page.getByLabel("Reporting period").selectOption("all");
  await page.getByRole("button",{name:"Apply period"}).click();
  await expect(page.getByText("Appearances",{exact:true}).locator("..").getByText("38",{exact:true})).toBeVisible();
  await expect(page.getByText("Club archive statistics",{exact:true})).toBeVisible();
  await expect(page.getByText("Goal contributions",{exact:true}).locator("..").getByText("45",{exact:true})).toBeVisible();
  await expect(page.getByText("Most recent match in selected archive period: Forward")).toBeVisible();

  await page.goto("/compare?a=demo-ace&b=demo-nova");
  await expect(page.getByText("Appearances",{exact:true}).locator("..").getByText("50",{exact:true})).toBeVisible();
  await page.getByRole("combobox",{name:"Source",exact:true}).selectOption("archive");
  await page.getByRole("button",{name:"Compare",exact:true}).click();
  await expect(page.getByText("Appearances",{exact:true}).locator("..").getByText("38",{exact:true})).toBeVisible();
  await expect(page.getByText("Synthetic demo archive totals.")).toBeVisible();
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
