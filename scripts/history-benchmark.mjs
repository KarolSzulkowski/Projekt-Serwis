import { chromium, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { createServer } from "node:net";
import { db, createOrder } from "../lib/db.js";
import { transaction } from "../lib/workshop-schema.js";

process.env.DATABASE_PATH = join(
  mkdtempSync(join(tmpdir(), "pitlane-history-")),
  "benchmark.sqlite",
);
const plate = (n) => "TEST " + String(n).padStart(3, "0");
transaction(db(), () => {
  for (let i = 0; i < 10000; i++) {
    const number = i % 250;
    createOrder({
      customer: "Klient " + number,
      vehicle: "Toyota Yaris",
      plate: plate(number),
      service: "Przegląd " + plate(number),
      mileage: 10000 + i,
      notes: "",
      status: "Wydane",
      due: "2026-12-01",
      cents: 10000,
    });
  }
});
const probe = createServer();
await new Promise((resolve) => probe.listen(0, "127.0.0.1", resolve));
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));
const baseURL = "http://127.0.0.1:" + port;
const server = spawn(
  process.execPath,
  [
    resolve("node_modules/next/dist/bin/next"),
    "start",
    "-H",
    "127.0.0.1",
    "-p",
    String(port),
  ],
  { stdio: "ignore", windowsHide: true, env: process.env },
);
let browser;
try {
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null)
      throw Error("Serwer testowy zakończył pracę.");
    try {
      if ((await fetch(baseURL + "/logowanie")).ok) break;
    } catch {}
    await delay(250);
  }
  browser = await chromium.launch();
  const password = randomUUID(),
    pages = [];
  const owner = await browser.newContext({ baseURL });
  expect(
    (
      await owner.request.post("/api/session", {
        data: { setup: true, password: randomUUID() },
      })
    ).ok(),
  ).toBeTruthy();
  expect(
    (
      await owner.request.post("/api/workshop/team", {
        data: { login: "pracownik", role: "advisor", password },
      })
    ).ok(),
  ).toBeTruthy();
  await owner.close();
  for (let user = 0; user < 5; user++) {
    const ctx = await browser.newContext({ baseURL, locale: "pl-PL" });
    const auth = await ctx.request.post("/api/session", {
      data: { login: "pracownik", password },
    });
    expect(auth.ok()).toBeTruthy();
    const page = await ctx.newPage();
    await page.goto("/kartoteki");
    await expect(
      page.getByRole("button", { name: "Historia · TEST 000" }),
    ).toBeVisible();
    pages.push(page);
  }
  const durations = [];
  await Promise.all(
    pages.map(async (page, user) => {
      for (let i = 0; i < 20; i++) {
        const target = plate(user * 20 + i);
        await page.getByPlaceholder("Model, numer lub nazwisko").fill(target);
        const start = performance.now();
        await page
          .getByRole("button", { name: "Historia · " + target, exact: true })
          .click();
        await expect(
          page.getByText("· Przegląd " + target, { exact: false }).first(),
        ).toBeVisible();
        durations.push(performance.now() - start);
      }
    }),
  );
  durations.sort((a, b) => a - b);
  const passed = durations.filter((t) => t <= 2000).length;
  console.log(
    "10 000 zleceń · 250 pojazdów · 5 sesji Chromium · " +
      passed +
      "/100 wyników do 2 s · p95 " +
      Math.round(durations[94]) +
      " ms",
  );
  if (passed < 95) process.exitCode = 1;
} finally {
  await browser?.close();
  server.kill();
}
