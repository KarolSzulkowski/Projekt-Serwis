import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
const send = (ctx, section, data) =>
  ctx.post("/api/workshop/" + section, { data });
const order = (request, plate, customer = "Jan Kowal") =>
  request.post("/api/orders", {
    data: {
      plate,
      customer,
      vehicle: "Toyota Yaris",
      service: "Kontrola hamulców",
      mileage: 80001,
      notes: "",
      status: "Do odbioru",
      cents: 30000,
      due: "2027-01-20",
    },
  });
test("Rezerwacja, przełożenie, kolizja i przyjęcie bez przepisywania pojazdu", async ({
  page,
  request,
}) => {
  const d = {
    bayId: 1,
    day: "2027-01-18",
    start: "08:00",
    end: "09:00",
    customer: "Ewa Wrona",
    vehicle: "Ford Focus",
    plate: "WND 1212",
    reason: "Diagnoza drgań",
  };
  expect((await send(request, "visit", d)).ok()).toBeTruthy();
  expect(
    (await send(request, "visit", { ...d, start: "08:59" })).status(),
  ).toBe(409);
  const calendar = async () =>
    (await (await request.get("/api/workshop/calendar?day=" + d.day)).json())
      .visits;
  const id = (await calendar())[0].id;
  expect(
    (
      await send(request, "visit", { ...d, id, start: "10:00", end: "11:00" })
    ).ok(),
  ).toBeTruthy();
  expect((await send(request, "visit", d)).ok()).toBeTruthy();
  const second = (await calendar()).find((v) => v.start === "08:00").id;
  expect((await send(request, "cancel", { id: second })).ok()).toBeTruthy();
  expect((await send(request, "visit", d)).ok()).toBeTruthy();
  await page.goto("/terminarz");
  await page.getByLabel("Plan na dzień").fill(d.day);
  const visit = page.locator("li").filter({ hasText: "10:00–11:00" });
  await visit.getByText("Obsłuż wizytę").click();
  await visit.getByLabel("Przebieg (km)").fill("41230");
  await visit.getByRole("button", { name: "Otwórz zlecenie" }).click();
  await expect(page.getByRole("heading", { name: "Ford Focus" })).toBeVisible();
  await expect(page.getByText(/Przebieg: 41230 km/)).toBeVisible();
  expect(
    (await send(request, "admit", { id, mileage: 41230, due: d.day })).ok(),
  ).toBeTruthy();
  const linked = (await calendar()).find((v) => v.id === id);
  expect(
    (await (await request.get("/api/orders/" + linked.orderId)).json())
      .customer,
  ).toBe(d.customer);
});
test("Magazyn, decyzje, blokada zamknięcia przez mechanika i zamrożenie karty", async ({
  request,
  playwright,
  page,
}) => {
  const id = (await (await order(request, "WP 7231")).json()).id;
  const other = (await (await order(request, "WP 7232")).json()).id;
  const sku = "FIL-" + randomUUID().slice(0, 8).toUpperCase();
  await send(request, "part", { sku, name: "Filtr kabinowy", cents: 4500 });
  const stock = async () =>
    await (await request.get("/api/workshop/stock")).json();
  const partId = (await stock()).parts.find((p) => p.sku === sku).id;
  const delivery = {
    supplier: "Test dostawy",
    reference: sku,
    lines: sku + ";2\nBRAK-" + sku + ";1",
  };
  expect((await send(request, "delivery", delivery)).status()).toBe(400);
  expect((await stock()).parts.find((p) => p.id === partId).quantity).toBe(0);
  delivery.lines = sku + ";2";
  expect((await send(request, "delivery", delivery)).ok()).toBeTruthy();
  expect((await send(request, "delivery", delivery)).status()).toBe(409);
  const move = (kind, qty, orderId = id) =>
    send(request, "movement", { kind, qty, orderId, partId });
  await move("wydanie", 2);
  await move("zwrot", 1);
  expect((await move("zwrot", 2)).status()).toBe(409);
  const race = await Promise.all([
    move("wydanie", 1, id),
    move("wydanie", 1, other),
  ]);
  expect(race.map((r) => r.status()).sort()).toEqual([200, 409]);
  expect((await stock()).parts.find((p) => p.id === partId).quantity).toBe(0);
  for (const scope of ["Filtr", "Filtr i diagnostyka"])
    expect(
      (
        await send(request, "decision", {
          orderId: id,
          scope,
          cents: 25000,
          outcome: "Akceptacja",
          day: "2027-01-18",
        })
      ).ok(),
    ).toBeTruthy();
  const mechanic = {
    login: "mechanik-" + randomUUID().slice(0, 8),
    password: randomUUID(),
  };
  expect((await send(request, "team", mechanic)).status()).toBe(201);
  const m = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3383",
    storageState: { cookies: [], origins: [] },
  });
  try {
    expect(
      (await m.post("/api/session", { data: mechanic })).ok(),
    ).toBeTruthy();
    expect(
      (
        await send(m, "progress", {
          orderId: id,
          diagnosis: "Zużyty filtr",
          workDone: "Wymiana filtra",
          waiting: true,
        })
      ).ok(),
    ).toBeTruthy();
    expect(
      (
        await m.patch("/api/orders/" + id, { data: { status: "Wydane" } })
      ).status(),
    ).toBe(403);
    expect(
      (
        await m.put("/api/orders/" + id, { data: { status: "Wydane" } })
      ).status(),
    ).toBe(403);
    expect((await send(m, "team", mechanic)).status()).toBe(403);
  } finally {
    await m.dispose();
  }
  await page.goto("/zlecenia/" + id);
  await expect(
    page.getByText("Filtr i diagnostyka", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Oczekiwanie na część", { exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Zmień na: Wydane" }).click();
  await page.getByRole("button", { name: "Zatwierdź wydanie" }).click();
  await expect(page.getByText("Wydane", { exact: true })).toBeVisible();
  expect((await move("zwrot", 1)).status()).toBe(409);
  expect((await request.delete("/api/orders/" + id)).status()).toBe(409);
  expect(
    (
      await (await request.get("/api/workshop/sheet?id=" + id)).json()
    ).decisions.map((d) => d.scope),
  ).toEqual(["Filtr i diagnostyka", "Filtr"]);
});
test("Historia pojazdu zachowuje wcześniejszego zleceniodawcę i nie miesza aut", async ({
  page,
  request,
}) => {
  const first = await (await order(request, "WS 331A", "Maciej Kot")).json();
  const next = await (await order(request, "ws331a", "Piotr Lis")).json();
  await order(request, "WS 331B", "Piotr Lis");
  expect(next.vehicleId).toBe(first.vehicleId);
  const history = await (
    await request.get("/api/workshop/history?id=" + first.vehicleId)
  ).json();
  expect(history.map((o) => o.customer)).toEqual(["Piotr Lis", "Maciej Kot"]);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/kartoteki");
  await page.getByRole("searchbox").fill("WS 331A");
  await page.getByRole("button", { name: "Historia · WS 331A" }).click();
  await expect(page.getByText(/Maciej Kot · 80001 km/)).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
});
