import { chromium, expect } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
export default async function prepare(config) {
  const { baseURL, storageState } = config.projects[0].use;
  const password = randomBytes(18).toString("base64url");
  process.env.PITLANE_TEST_PASSWORD = password;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ baseURL });
    await page.goto("/logowanie");
    await expect(
      page.getByRole("heading", { name: "Aktywuj konto administratora" }),
    ).toBeVisible();
    await expect(page.getByLabel("Login")).toHaveValue("admin");
    await page.getByLabel("Nowe hasło").fill(password);
    await page.getByLabel("Powtórz hasło").fill(password);
    await page.getByRole("button", { name: "Aktywuj konto" }).click();
    await expect(
      page.getByRole("heading", { name: "Dyspozytornia" }),
    ).toBeVisible();
    await mkdir("test-results", { recursive: true });
    await page.context().storageState({ path: storageState });
  } finally {
    await browser.close();
  }
}
