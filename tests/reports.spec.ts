import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";

test("report selection, downloads and print view use the selected period", async ({ page }, testInfo) => {
  await page.goto("/dashboard/reports");
  await expect(page.getByText("Dec 20, 2026", { exact: true }).first()).toBeVisible();
  await expect.poll(async () => (await page.locator(".recharts-bar-rectangle .recharts-rectangle").first().boundingBox())?.height ?? 0).toBeGreaterThan(1);
  await page.screenshot({ path: testInfo.outputPath("session-report.png"), fullPage: true, caret: "initial" });

  await page.getByText(/1\. Nova/).first().click();
  await expect(page.getByText("Position contribution:", { exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("player-breakdown.png"), fullPage: true, caret: "initial" });

  const [sessionCsv] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "CSV" }).click()]);
  const sessionCsvPath = testInfo.outputPath("session-report.csv");
  await sessionCsv.saveAs(sessionCsvPath);
  expect(await readFile(sessionCsvPath, "utf8")).toContain("Dec 20, 2026");
  const [sessionPng] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "PNG" }).click()]);
  const sessionPngPath = testInfo.outputPath("session-export.png");
  await sessionPng.saveAs(sessionPngPath);
  expect((await readFile(sessionPngPath)).subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");

  await page.getByRole("button", { name: "Weekly Reports" }).click();
  await expect(page.getByText("Week of 2026-12-14", { exact: true }).first()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("weekly-report.png"), fullPage: true, caret: "initial" });
  const [weeklyCsv] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "CSV" }).click()]);
  const weeklyCsvPath = testInfo.outputPath("weekly-report.csv");
  await weeklyCsv.saveAs(weeklyCsvPath);
  expect(await readFile(weeklyCsvPath, "utf8")).toContain("Week of 2026-12-14");
  const [weeklyPng] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "PNG" }).click()]);
  const weeklyPngPath = testInfo.outputPath("weekly-export.png");
  await weeklyPng.saveAs(weeklyPngPath);
  expect((await readFile(weeklyPngPath)).subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");

  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { name: "Fr3sh FC performance report" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Print / Save as PDF" })).toBeHidden();
  await page.emulateMedia({ media: "screen" });

  await page.getByRole("button", { name: "Next report" }).click();
  await expect(page.getByText(/Incomplete reporting period/)).toBeVisible();
  await expect(page.getByText(/approval is unavailable in demo mode/i)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("approval-unavailable.png"), fullPage: true, caret: "initial" });
  const [incompleteCsv] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "CSV" }).click()]);
  const incompleteCsvPath = testInfo.outputPath("incomplete-week.csv");
  await incompleteCsv.saveAs(incompleteCsvPath);
  expect(await readFile(incompleteCsvPath, "utf8")).toContain("Incomplete: available archived matches only");
  const [incompletePng] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "PNG" }).click()]);
  await incompletePng.saveAs(testInfo.outputPath("incomplete-week.png"));
  await page.getByRole("button", { name: "Player Analytics" }).click();
  await page.screenshot({ path: testInfo.outputPath("player-analytics.png"), fullPage: true, caret: "initial" });
  await page.goto("/dashboard/incidents");
  await page.screenshot({ path: testInfo.outputPath("incidents.png"), fullPage: true, caret: "initial" });
});
