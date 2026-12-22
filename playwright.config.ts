import { defineConfig, devices } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";

export default defineConfig({
  testDir: "./tests",
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR ?? join(tmpdir(), `fr3sh-admin-playwright-${process.pid}`),
  use: { baseURL: "http://127.0.0.1:31491" },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 31491",
    url: "http://127.0.0.1:31491/dashboard",
    reuseExistingServer: false,
    env: { DASHBOARD_DEMO_MODE: "true", NEXT_PUBLIC_DASHBOARD_DEMO_MODE: process.env.PLAYWRIGHT_APPROVAL_MODE === "true" ? "false" : "true" },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
