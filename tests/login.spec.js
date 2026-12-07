import { test, expect } from "@playwright/test";
test.use({ storageState: { cookies: [], origins: [] } });
test("Chronione strony i API wymagają zalogowania pracownika", async ({
  page,
  request,
}) => {
  for (const url of [
    "/cennik",
    "/ustawienia",
    "/zlecenia/nowe",
    "/zlecenia/1",
  ]) {
    await page.goto(url);
    await expect(page).toHaveURL(/\/logowanie$/);
  }
  for (const endpoint of [
    "/api/orders",
    "/api/orders/1",
    "/api/settings",
    "/api/overview",
  ]) {
    expect((await request.get(endpoint)).status()).toBe(401);
  }
  expect((await request.post("/api/orders", { data: {} })).status()).toBe(401);
  expect(
    (
      await request.put("/api/settings/account", { data: { name: "Test" } })
    ).status(),
  ).toBe(401);
  expect((await request.delete("/api/orders/1")).status()).toBe(401);
  expect(
    (
      await request.post("/api/session", {
        data: { setup: true, password: "x".repeat(12) },
      })
    ).status(),
  ).toBe(409);
});
test("Pracownik loguje się, sprawdza cennik i kończy sesję", async ({
  page,
}) => {
  await page.goto("/logowanie");
  await page.getByLabel("Hasło", { exact: true }).fill("błędne hasło");
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Niepoprawny login lub hasło." }),
  ).toBeVisible();
  await page
    .getByLabel("Hasło", { exact: true })
    .fill(process.env.PITLANE_TEST_PASSWORD);
  await page.getByRole("button", { name: "Zaloguj się" }).click();
  await page.getByRole("link", { name: "Cennik usług" }).click();
  await expect(page.getByText("100–200 zł").first()).toBeVisible();
  await page.getByRole("link", { name: "Ustawienia", exact: true }).click();
  await page.getByRole("button", { name: "Wyloguj się" }).click();
  await expect(page).toHaveURL(/\/logowanie$/);
  expect((await page.request.get("/api/orders")).status()).toBe(401);
});
