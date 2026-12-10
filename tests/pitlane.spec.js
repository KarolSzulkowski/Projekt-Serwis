import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { ticket } from "../lib/model.js";
function sample(overrides = {}) {
  return {
    vehicle: "Toyota Yaris",
    plate: "WX TEST",
    customer: "Klient testowy",
    service: "Diagnostyka silnika",
    notes: "",
    status: "Przyjęte",
    due: "2027-01-16",
    cents: 45000,
    ...overrides,
  };
}
async function create(request, overrides) {
  const res = await request.post("/api/orders", { data: sample(overrides) });
  expect(res.status()).toBe(201);
  return res.json();
}
test("Karta przesuwa zlecenie o jeden etap i usuwa alarm po wydaniu", async ({
  page,
  request,
}) => {
  const order = await create(request, {
    due: "2000-01-01",
    notes: "Pozostawić przy odbiorze",
  });
  const url = "/api/orders/" + order.id;
  const patch = (status) => request.patch(url, { data: { status } });
  expect((await patch("Do odbioru")).status()).toBe(409);
  await page.goto("/zlecenia/" + order.id);
  await expect(page.getByText(/01\.01\.2000 · Po terminie/)).toHaveCSS(
    "color",
    "rgb(180, 35, 53)",
  );
  for (const status of ["W naprawie", "Do odbioru", "Wydane"]) {
    await page.getByRole("button", { name: "Zmień na: " + status }).click();
    if (status === "Wydane")
      await page.getByRole("button", { name: "Zatwierdź wydanie" }).click();
    await expect(page.getByText(status, { exact: true })).toBeVisible();
    expect((await patch(status)).status()).toBe(409);
  }
  await expect(page.getByRole("button", { name: /Zmień na/ })).toHaveCount(0);
  await expect(page.getByText(/Po terminie/)).toHaveCount(0);
  expect(await (await request.get(url)).json()).toEqual({
    ...order,
    status: "Wydane",
  });
});
test("Rejestr oznacza tylko otwarte zlecenia z wcześniejszym terminem", async ({
  page,
  request,
}) => {
  await page.clock.setFixedTime(new Date(2027, 5, 10, 12));
  const customer = randomUUID();
  for (const [due, status] of [
    ["2027-06-09", "Do odbioru"],
    ["2027-06-09", "Wydane"],
    ["2027-06-10", "Przyjęte"],
    ["2027-06-11", "W naprawie"],
  ]) {
    await create(request, { customer, due, status });
  }
  await page.goto("/zlecenia");
  await page.getByLabel("Szukaj zlecenia").fill(customer);
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await expect(page.locator("tbody .overdue")).toHaveText(
    "Odbiór 09.06.2027 · Po terminie",
  );
  await expect(page.locator("tbody .overdue")).toHaveCSS(
    "color",
    "rgb(180, 35, 53)",
  );
});
test("Pulpit prowadzi do zaległych odbiorów, a wyszukiwarka przekazuje frazę do rejestru", async ({
  page,
  request,
}) => {
  const customer = randomUUID();
  const late = await create(request, { customer, due: "2000-01-01" });
  const issued = await create(request, {
    customer,
    due: "2000-01-01",
    status: "Wydane",
  });
  await page.goto("/");
  await page.locator('a[href="/zlecenia?overdue=1"]').click();
  await page.getByLabel("Szukaj zlecenia").fill(customer);
  await expect(page.locator("tbody .idcell")).toHaveText([ticket(late.id)]);
  await page.goto("/cennik");
  await page.keyboard.press("/");
  const search = page.getByLabel("Przeszukaj rejestr");
  await expect(search).toBeFocused();
  await search.fill(customer);
  await search.press("Enter");
  await expect(page.getByLabel("Szukaj zlecenia")).toHaveValue(customer);
  await expect(page.locator("tbody .idcell")).toHaveText([
    ticket(issued.id),
    ticket(late.id),
  ]);
});
test("Pusta dyspozytornia prowadzi do przyjęcia pierwszego pojazdu", async ({
  page,
}) => {
  // Odpowiedź izoluje pusty stan niezależnie od kolejności testów. Inne scenariusze używają rzeczywistej bazy.
  await page.route("**/api/overview", async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    for (const key of Object.keys(data.counts)) data.counts[key] = 0;
    data.week.forEach((d) => (d.count = 0));
    await route.fulfill({ json: { ...data, latest: [] } });
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Dodaj pierwsze zlecenie" }).click();
  await expect(
    page.getByRole("heading", { name: "Nowe zlecenie" }),
  ).toBeVisible();
});
test("Formularz blokuje brakujące dane i błędną kwotę", async ({ page }) => {
  let writes = 0;
  page.on("request", (req) => {
    if (req.method() === "POST" && req.url().endsWith("/api/orders")) writes++;
  });
  await page.goto("/zlecenia/nowe");
  await page.getByLabel("Wycena brutto").fill("-1");
  await page.getByRole("button", { name: "Zapisz zlecenie" }).click();
  await expect(page.getByLabel("Marka", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.getByLabel("Wycena brutto")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  expect(writes).toBe(0);
});
test("Dyspozytor dodaje, edytuje i usuwa zlecenie z potwierdzeniem", async ({
  page,
  request,
}) => {
  await page.goto("/zlecenia/nowe");
  const make = page.getByLabel("Marka", { exact: true });
  const model = page.getByLabel("Model", { exact: true });
  await expect(model).toBeDisabled();
  await make.selectOption("BMW");
  await expect(
    model.getByRole("option", { name: "Seria 3", exact: true }),
  ).toHaveCount(1);
  await expect(model.getByRole("option", { name: "320d Touring" })).toHaveCount(
    0,
  );
  await make.selectOption("Toyota");
  await model.selectOption("Yaris");
  await make.selectOption("Saab");
  await expect(model).toHaveValue("");
  await expect(model.getByRole("option", { name: "Yaris" })).toHaveCount(0);
  await page.getByRole("button", { name: "Zapisz zlecenie" }).click();
  await expect(model).toHaveAccessibleDescription("Wybierz model pojazdu.");
  await model.selectOption("9-3");
  await page.getByLabel("Numer rejestracyjny").fill("WA TEST");
  await page.getByLabel("Klient", { exact: true }).fill("Anna Kot");
  await page
    .getByLabel("Usługa lub zgłoszona usterka")
    .fill("Serwis klimatyzacji");
  await page.getByLabel("Wycena brutto").fill("345,67");
  await page.getByRole("button", { name: "Zapisz zlecenie" }).click();
  await expect(page.getByText("Zapisano zlecenie.")).toBeVisible();
  const id = new URL(page.url()).pathname.split("/").pop();
  expect((await (await request.get("/api/orders/" + id)).json()).cents).toBe(
    34567,
  );
  await page.getByRole("link", { name: "Edytuj zlecenie" }).click();
  await expect(make).toHaveValue("Saab");
  await expect(model).toHaveValue("9-3");
  await page.getByLabel("Status naprawy").selectOption("Do odbioru");
  await page.getByRole("button", { name: "Zapisz zlecenie" }).click();
  await expect(page.getByText("Do odbioru", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Usuń zlecenie" }).click();
  await page.getByRole("button", { name: "Anuluj" }).click();
  await expect(page.getByRole("heading", { name: "Saab 9-3" })).toBeVisible();
  await page.getByRole("button", { name: "Usuń zlecenie" }).click();
  await page.getByRole("button", { name: "Potwierdź usunięcie" }).click();
  await expect(page.getByText("Usunięto zlecenie.")).toBeVisible();
  expect((await request.get("/api/orders/" + id)).status()).toBe(404);
});
test("Edycja zachowuje nazwę pojazdu spoza katalogu", async ({
  page,
  request,
}) => {
  const name = "Alfa Romeo 1750 Spider Veloce";
  const order = await create(request, { vehicle: name });
  await page.goto("/zlecenia/" + order.id + "/edycja");
  await expect(page.getByLabel("Marka i model spoza listy")).toHaveValue(name);
  await page.getByRole("button", { name: "Zapisz zlecenie" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
});
test("API odrzuca złą datę, złą kwotę i niepoprawny JSON", async ({
  request,
}) => {
  const res = await request.post("/api/orders", {
    data: sample({ due: "2027-02-31", cents: 2.5 }),
  });
  expect(res.status()).toBe(400);
  expect((await res.json()).fields).toMatchObject({
    due: expect.any(String),
    cents: expect.any(String),
  });
  const malformed = await request.post("/api/orders", {
    data: "{",
    headers: { "Content-Type": "application/json" },
  });
  expect(malformed.status()).toBe(400);
  expect((await request.get("/api/orders/abc")).status()).toBe(404);
});
test("API sortuje i stronicuje przefiltrowane wyniki", async ({ request }) => {
  const tag = randomUUID();
  const first = await create(request, { customer: tag });
  const second = await create(request, { customer: tag });
  await create(request, { customer: tag, status: "Wydane" });
  const params = { q: tag, status: "Przyjęte", size: 1, page: 1 };
  const page1 = await (await request.get("/api/orders", { params })).json();
  expect(page1.total).toBe(2);
  expect(page1.items.map((o) => o.id)).toEqual([second.id]);
  const page2 = await (
    await request.get("/api/orders", { params: { ...params, page: 2 } })
  ).json();
  expect(page2.items[0].id).toBe(first.id);
  expect((await request.get("/api/orders?size=0")).status()).toBe(400);
});
test("Sortowanie rejestru obejmuje wszystkie strony wyników wyszukiwania", async ({
  page,
  request,
}) => {
  const customer = randomUUID();
  const orders = [];
  for (let i = 0; i < 9; i++) {
    orders.push(
      await create(request, {
        customer,
        cents: (i + 1) * 101,
        due: "2027-01-0" + (9 - i),
      }),
    );
  }
  await create(request, { customer, cents: 0, status: "Wydane" });
  await page.goto("/zlecenia");
  await page.getByLabel("Szukaj zlecenia").fill(customer);
  await page.getByLabel("Filtr statusu").selectOption("Przyjęte");
  const sort = page.getByLabel("Sortowanie");
  await sort.selectOption("price-asc");
  const ids = page.locator("tbody .idcell");
  await expect(ids).toHaveText(orders.slice(0, 8).map((o) => ticket(o.id)));
  await page.getByRole("button", { name: "Następna" }).click();
  await expect(ids).toHaveText([ticket(orders[8].id)]);
  for (const [mode, first] of [
    ["price-desc", 8],
    ["due-asc", 8],
    ["due-desc", 0],
    ["created-asc", 0],
    ["created-desc", 8],
  ]) {
    await sort.selectOption(mode);
    await expect(ids).toHaveCount(8);
    await expect(ids.first()).toHaveText(ticket(orders[first].id));
  }
  expect((await request.get("/api/orders?sort=unknown")).status()).toBe(400);
});
test("Wyszukiwanie i filtr statusu współdziałają w rejestrze", async ({
  page,
  request,
}) => {
  const order = await create(request, { plate: "WS FILTR" });
  await page.goto("/zlecenia");
  await page.getByRole("textbox", { name: "Szukaj zlecenia" }).fill("WS FILTR");
  await expect(
    page.getByRole("link", { name: ticket(order.id), exact: true }),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: "Filtr statusu" })
    .selectOption("Wydane");
  await expect(page.getByText("Brak pasujących zleceń")).toBeVisible();
  await page.getByRole("button", { name: "Wyczyść filtry" }).click();
  await expect(
    page.getByRole("link", { name: ticket(order.id), exact: true }),
  ).toBeVisible();
});
test("Konto pracownika zachowuje nazwę i pokazuje wyłącznie aktualne ustawienia", async ({
  page,
  request,
}) => {
  await page.goto("/ustawienia");
  await expect(page.getByRole("button", { name: "Rozliczenia" })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("button", { name: "Strefa niebezpieczna" }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Nazwa warsztatu")).toHaveCount(0);
  const name = page.getByLabel("Nazwa użytkownika");
  await name.fill("A");
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await name.fill("Anna Kowal");
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();
  await expect(page.getByText("Zapisano", { exact: true })).toBeVisible();
  await page.reload();
  await expect(name).toHaveValue("Anna Kowal");
  const data = await (await request.get("/api/settings")).json();
  expect(data.account).toEqual({ name: "Anna Kowal" });
  expect(data.billing).toBeUndefined();
  expect(
    (await request.put("/api/settings/billing", { data: {} })).status(),
  ).toBe(404);
});
test("Mobilne menu i długi wiersz mieszczą się na ekranie 360 px", async ({
  page,
  request,
}) => {
  await create(request, {
    vehicle: "Volvo XC90",
    service: "Kontrola luzu zawieszenia i geometrii kół. ".repeat(6),
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Otwórz menu" }).click();
  await page.getByRole("link", { name: "Zlecenia", exact: true }).click();
  await expect(page.getByText("Volvo XC90", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
});
test("Po błędzie sieci użytkownik może ponowić pobranie danych", async ({
  page,
}) => {
  await page.route(
    "**/api/overview",
    (route) =>
      route.fulfill({ status: 503, json: { error: "Przerwa w połączeniu." } }),
    { times: 1 },
  );
  await page.goto("/");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Przerwa w połączeniu.",
  );
  await page.getByRole("button", { name: "Spróbuj ponownie" }).click();
  await expect(
    page.getByRole("heading", { name: "Stan warsztatu" }),
  ).toBeVisible();
});
test("Preferencja powiadomień steruje odsyłaczem do gotowych napraw", async ({
  page,
  request,
}) => {
  await create(request, { status: "Do odbioru" });
  await page.goto("/ustawienia");
  await page.getByRole("button", { name: "Powiadomienia" }).click();
  await page.getByRole("switch").click();
  await page.getByRole("button", { name: "Zapisz zmiany" }).click();
  await expect(page.getByText("Zapisano", { exact: true })).toBeVisible();
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Ostatnie zlecenia" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Gotowe do odbioru/ }),
  ).toHaveCount(0);
});
