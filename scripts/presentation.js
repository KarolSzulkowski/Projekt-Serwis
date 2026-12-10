import { randomBytes, scryptSync } from "node:crypto";
import { applyWorkshopChange } from "../lib/workshop.js";

const deliveries = [
  [
    "Moto-Filtr Demo",
    "DEMO/PZ/01",
    [
      ["OLE-5W30-1L", "Olej silnikowy 5W-30 · 1 l", 4200, 24],
      ["FO-210", "Filtr oleju z uszczelką", 2850, 12],
      ["FP-118", "Filtr powietrza silnika", 4600, 8],
      ["FK-310", "Filtr kabinowy węglowy", 5900, 6],
      ["PL-G12-1L", "Płyn chłodniczy G12 · 1 l", 2500, 15],
    ],
  ],
  [
    "Hamulce i Napęd Demo",
    "DEMO/PZ/02",
    [
      ["KH-204", "Klocki hamulcowe przednie · komplet", 16500, 5],
      ["TH-288", "Tarcza hamulcowa wentylowana 288 mm", 13500, 8],
      ["PH-DOT4", "Płyn hamulcowy DOT 4 · 0,5 l", 2400, 10],
      ["PK-6PK", "Pasek osprzętu 6PK", 7900, 4],
      ["SW-IR", "Świeca zapłonowa irydowa", 5200, 16],
    ],
  ],
];
const slots = [
  ["Podnośnik 1", "08:00", "09:30"],
  ["Diagnostyka", "09:00", "10:00"],
  ["Podnośnik 2", "10:00", "11:30"],
  ["Podnośnik 1", "13:00", "14:30"],
];
export function seedWorkshop(sql, dateAt, cars) {
  const claim = sql.prepare(
    "INSERT INTO demo_imports(batch) VALUES(?) ON CONFLICT DO NOTHING",
  );
  let parts = 0,
    visits = 0;
  if (claim.run("magazyn-pokaz-v1").changes) {
    for (const [supplier, reference, items] of deliveries) {
      const lines = [];
      for (const [code, name, cents, quantity] of items) {
        const sku = "DEMO-" + code;
        if (sql.prepare("SELECT 1 FROM parts WHERE sku=?").get(sku)) continue;
        applyWorkshopChange(sql, "part", { sku, name, cents });
        lines.push(sku + ";" + quantity);
        parts++;
      }
      if (lines.length)
        applyWorkshopChange(sql, "delivery", {
          supplier,
          reference,
          lines: lines.join("\n"),
        });
    }
  }
  for (let offset = 0; offset < 3; offset++) {
    const day = dateAt(offset);
    if (!claim.run("terminarz-pokaz-v1-" + day).changes) continue;
    const ordinal = Math.floor(Date.parse(day) / 86400000);
    for (const [index, [bay, start, end]] of slots.entries()) {
      const bayId = sql
        .prepare("SELECT id FROM bays WHERE name=?")
        .get(bay)?.id;
      if (
        !bayId ||
        sql
          .prepare(
            "SELECT id FROM visits WHERE day=? AND bayId=? AND start<? AND end>? AND cancelled=0",
          )
          .get(day, bayId, end, start)
      )
        continue;
      const [vehicle, plate, customer, reason] =
        cars[(ordinal * slots.length + index) % cars.length];
      applyWorkshopChange(sql, "visit", {
        bayId,
        day,
        start,
        end,
        vehicle,
        plate,
        customer,
        reason,
      });
      visits++;
    }
  }
  return { parts, visits };
}
export function seedDemoAdmin(sql) {
  const existing = sql
    .prepare("SELECT role FROM mechanics WHERE login='admin'")
    .get();
  if (existing) {
    if (existing.role !== "admin")
      throw new Error("Login admin jest zajęty przez inne konto.");
    return;
  }
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync("admin123", salt, 64).toString("hex");
  sql
    .prepare(
      "INSERT INTO mechanics(login,salt,password_hash,role) VALUES('admin',?,?,'admin')",
    )
    .run(salt, hash);
}
