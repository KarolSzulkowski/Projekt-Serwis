import { defineConfig } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";

const baseURL = "http://127.0.0.1:3383";
export default defineConfig({
  testDir: "./tests",
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    locale: "pl-PL",
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3383",
    url: baseURL + "/api/orders",
    reuseExistingServer: false,
    env: {
      DATABASE_PATH: resolve(
        "test-results",
        "pitlane-" + randomUUID() + ".sqlite",
      ),
    },
  },
});
