import { defineConfig, devices } from "@playwright/test";

const jsonOutputFile = process.env.PLAYWRIGHT_JSON_OUTPUT_FILE;
const reporters: [string, any?][] = [["list"]];
if (jsonOutputFile) {
  reporters.push(["json", { outputFile: jsonOutputFile }]);
}

const baseURL = process.env.UI_BASE_URL || process.env.BASE_URL || "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: reporters,
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
