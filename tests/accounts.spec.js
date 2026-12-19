import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { migrateWorkshop } from "../lib/workshop-schema.js";

const team = "/api/workshop/team";
const passwordPath = "/api/settings/password";
const credentials = (role) => ({
  login: role + "-" + randomUUID().slice(0, 8),
  password: randomUUID(),
  role,
});
const fresh = { storageState: { cookies: [], origins: [] } };
const login = (client, { login, password }) =>
  client.post("/api/session", { data: { login, password } });

test("Tylko administrator zarządza kontami, a API chroni jego własny dostęp", async ({
  request,
  browser,
  baseURL,
}) => {
  const list = await (await request.get(team)).json();
  expect(list).toContainEqual({
    login: "admin",
    role: "admin",
    blocked: false,
  });
  for (const user of list)
    expect(Object.keys(user).sort()).toEqual(["blocked", "login", "role"]);
  for (const change of [{ role: "advisor" }, { blocked: true }]) {
    expect(
      (
        await request.patch(team, { data: { login: "admin", ...change } })
      ).status(),
    ).toBe(409);
  }
  expect(
    (await request.post(team, { data: credentials("invalid") })).status(),
  ).toBe(400);
  expect(
    (
      await request.patch(team, { data: { login: "missing", role: "owner" } })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.patch(team, {
        data: { login: "missing", blocked: "false" },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.patch(team, { data: { login: "missing", blocked: true } })
    ).status(),
  ).toBe(404);

  for (const role of ["advisor", "mechanic"]) {
    const data = credentials(role);
    expect((await request.post(team, { data })).status()).toBe(201);
    expect((await request.post(team, { data })).status()).toBe(409);
    const ctx = await browser.newContext({ ...fresh, baseURL });
    try {
      const api = ctx.request;
      expect((await api.get(team)).status()).toBe(401);
      expect((await api.put(passwordPath, { data: {} })).status()).toBe(401);
      expect((await login(api, data)).ok()).toBeTruthy();
      expect((await api.get(team)).status()).toBe(403);
      expect(
        (await api.post(team, { data: credentials("admin") })).status(),
      ).toBe(403);
      expect(
        (
          await api.patch(team, { data: { login: data.login, role: "admin" } })
        ).status(),
      ).toBe(403);
      expect(
        (
          await api.patch(team, { data: { login: "admin", blocked: true } })
        ).status(),
      ).toBe(403);
      const page = await ctx.newPage();
      await page.goto("/ustawienia");
      await expect(
        page.getByRole("button", { name: "Hasło", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Konta pracowników" }),
      ).toHaveCount(0);
      if (role === "advisor") {
        const original = await (await request.get("/api/settings")).json();
        expect(
          (
            await api.put("/api/settings/account", {
              data: { name: "Doradca Marta" },
            })
          ).ok(),
        ).toBeTruthy();
        expect(
          (await (await api.get("/api/settings")).json()).account.name,
        ).toBe("Doradca Marta");
        expect(
          (await (await request.get("/api/settings")).json()).account,
        ).toEqual(original.account);
      }
    } finally {
      await ctx.close();
    }
  }
});

test("Dodanie konta, zmiana roli, blokada i odblokowanie unieważniają poprzedni dostęp", async ({
  page,
  playwright,
  baseURL,
}) => {
  const user = {
    login: "doradca-" + randomUUID().replaceAll("-", ""),
    password: randomUUID(),
  };
  await page.goto("/ustawienia");
  await page.getByRole("button", { name: "Konta pracowników" }).click();
  await page.getByRole("button", { name: "Dodaj konto" }).click();
  await page.getByLabel("Login", { exact: true }).fill(user.login);
  await page.getByLabel("Rola", { exact: true }).selectOption("advisor");
  await page.getByLabel("Hasło początkowe").fill(user.password);
  await page.getByRole("button", { name: "Utwórz konto" }).click();
  const row = page.getByRole("listitem", { name: user.login });
  await expect(row.getByRole("combobox")).toHaveValue("advisor");
  const api = await playwright.request.newContext({ ...fresh, baseURL });
  try {
    expect((await login(api, user)).ok()).toBeTruthy();
    expect((await api.get(team)).status()).toBe(403);
    await row.getByRole("combobox").selectOption("admin");
    await row.getByRole("button", { name: "Zapisz rolę" }).click();
    await page.getByRole("button", { name: "Zmień rolę" }).click();
    await expect(page.getByText(/Zmieniono rolę konta/)).toBeVisible();
    expect((await api.get("/api/orders")).status()).toBe(401);
    expect((await login(api, user)).ok()).toBeTruthy();
    expect((await api.get(team)).status()).toBe(200);
    await page.setViewportSize({ width: 360, height: 800 });
    await row.getByRole("button", { name: "Zablokuj" }).click();
    await page.getByRole("button", { name: "Anuluj" }).click();
    expect((await api.get(team)).status()).toBe(200);
    await row.getByRole("button", { name: "Zablokuj" }).click();
    await page.getByRole("button", { name: "Zablokuj konto" }).click();
    await expect(row.getByText("Zablokowane")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
    expect((await api.get(team)).status()).toBe(401);
    expect((await login(api, user)).status()).toBe(401);
    await row.getByRole("button", { name: "Odblokuj" }).click();
    await page.getByRole("button", { name: "Odblokuj konto" }).click();
    await expect(row.getByText("Aktywne")).toBeVisible();
    expect((await api.get(team)).status()).toBe(401);
    expect((await login(api, user)).ok()).toBeTruthy();
    expect((await api.get(team)).status()).toBe(200);
    expect(
      (
        await page.request.patch(team, {
          data: { login: user.login, role: "mechanic" },
        })
      ).ok(),
    ).toBeTruthy();
    expect((await api.get(team)).status()).toBe(401);
    expect((await login(api, user)).ok()).toBeTruthy();
    expect((await api.get(team)).status()).toBe(403);
    expect((await api.post("/api/orders", { data: {} })).status()).toBe(403);
  } finally {
    await api.dispose();
  }
});

for (const role of ["mechanic", "advisor", "admin"]) {
  test(
    "Zmiana własnego hasła kończy inne sesje · " + role,
    async ({ request, browser, playwright, baseURL }) => {
      const data = credentials(role),
        newPassword = randomUUID();
      expect((await request.post(team, { data })).status()).toBe(201);
      const ctx = await browser.newContext({ ...fresh, baseURL });
      const other = await playwright.request.newContext({ ...fresh, baseURL });
      try {
        const api = ctx.request;
        expect((await login(api, data)).ok()).toBeTruthy();
        expect((await login(other, data)).ok()).toBeTruthy();
        expect(
          (
            await api.put(passwordPath, {
              data: {
                login: "admin",
                currentPassword: data.password,
                newPassword,
              },
            })
          ).status(),
        ).toBe(400);
        expect(
          (
            await api.put(passwordPath, {
              data: { currentPassword: data.password, newPassword: "123" },
            })
          ).status(),
        ).toBe(400);
        const page = await ctx.newPage();
        await page.goto("/ustawienia");
        await page.getByRole("button", { name: "Hasło", exact: true }).click();
        const save = page.getByRole("button", { name: "Zmień hasło" });
        await page.getByLabel("Obecne hasło").fill("błędne");
        await page.getByLabel("Nowe hasło (min. 10 znaków)").fill(newPassword);
        await page.getByLabel("Powtórz nowe hasło").fill(randomUUID());
        await save.click();
        await expect(page.getByText(/Wpisz jednakowe hasła/)).toBeVisible();
        await page.getByLabel("Powtórz nowe hasło").fill(newPassword);
        await save.click();
        await expect(
          page.getByText(/Obecne hasło jest nieprawidłowe/),
        ).toBeVisible();
        await page.getByLabel("Obecne hasło").fill(data.password);
        await save.click();
        await expect(page.getByText("Hasło zostało zmienione.")).toBeVisible();
        expect((await api.get("/api/orders")).status()).toBe(200);
        expect((await other.get("/api/orders")).status()).toBe(401);
        expect((await login(other, data)).status()).toBe(401);
        expect(
          (
            await login(other, { login: data.login, password: newPassword })
          ).status(),
        ).toBe(200);
      } finally {
        await other.dispose();
        await ctx.close();
      }
    },
  );
}

test("Migracja nie przyznaje doradcy roli administratora ani nie zmienia danych logowania", async ({}, info) => {
  const file = info.outputPath("legacy.sqlite");
  const sql = new DatabaseSync(file);
  try {
    sql.exec(`
      PRAGMA user_version=3;
      CREATE TABLE employee(id INTEGER PRIMARY KEY,salt TEXT,password_hash TEXT,failures INTEGER,cooldown INTEGER);
      INSERT INTO employee VALUES(1,'salt1','hash1',2,45);
      CREATE TABLE mechanics(login TEXT PRIMARY KEY,salt TEXT,password_hash TEXT,failures INTEGER,cooldown INTEGER,role TEXT);
      INSERT INTO mechanics VALUES('adam','salt2','hash2',1,34,'mechanic');
      CREATE TABLE sessions(digest TEXT PRIMARY KEY, expires INTEGER, login TEXT);
      INSERT INTO sessions VALUES('session',12345,'pracownik');
      CREATE TABLE settings(section TEXT PRIMARY KEY,value TEXT);
      INSERT INTO settings VALUES('account','{"name":"Kinga"}');
    `);
    migrateWorkshop(sql);
    migrateWorkshop(sql);
    const list = () => sql.prepare("SELECT * FROM staff ORDER BY login").all();
    expect(list()).toEqual([
      {
        login: "adam",
        role: "mechanic",
        blocked: 0,
        salt: "salt2",
        password_hash: "hash2",
        failures: 1,
        cooldown: 34,
        display_name: null,
      },
      {
        login: "pracownik",
        role: "advisor",
        blocked: 0,
        salt: "salt1",
        password_hash: "hash1",
        failures: 2,
        cooldown: 45,
        display_name: "Kinga",
      },
    ]);
    expect(sql.prepare("SELECT login FROM sessions").get().login).toBe(
      "pracownik",
    );
    const init = () =>
      execFileSync(process.execPath, ["scripts/init-admin.js"], {
        env: { ...process.env, DATABASE_PATH: file },
        stdio: "pipe",
      });
    init();
    const accounts = list();
    expect(accounts).toHaveLength(3);
    expect(accounts.find((user) => user.login === "admin").role).toBe("admin");
    init();
    expect(list()).toEqual(accounts);
  } finally {
    sql.close();
  }
});
