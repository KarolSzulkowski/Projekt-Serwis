import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { dayKey, defaultSettings, statuses } from "./model.js";

import { identify, migrateWorkshop } from "./workshop-schema.js";

let connection;
export function db() {
  if (connection) return connection;
  const path = resolve(
    /* turbopackIgnore: true */ process.env.DATABASE_PATH ||
      "./data/pitlane.sqlite",
  );
  mkdirSync(dirname(path), { recursive: true });
  const sql = new DatabaseSync(path);
  sql.function("fold_pl", { deterministic: true }, (text) =>
    text.toLocaleLowerCase("pl-PL"),
  );
  sql.exec(`PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT, vehicle TEXT NOT NULL, plate TEXT NOT NULL,
      customer TEXT NOT NULL, service TEXT NOT NULL, notes TEXT NOT NULL, status TEXT NOT NULL,
      due TEXT NOT NULL, cents INTEGER NOT NULL CHECK(cents>=0), created TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (section TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL);`);
  migrateWorkshop(sql);
  connection = sql;
  return sql;
}
const fields = [
  "vehicle",
  "plate",
  "customer",
  "service",
  "notes",
  "status",
  "due",
  "cents",
];
const values = (data) =>
  fields.map((key) =>
    typeof data[key] === "string" ? data[key].trim() : data[key],
  );
export const getOrder = (id) =>
  db().prepare("SELECT * FROM orders WHERE id=?").get(id);
export function createOrder(data, created = dayKey()) {
  return writeOrder(data, created);
}
export function updateOrder(id, data) {
  return writeOrder(data, null, id);
}

function writeOrder(data, created, id) {
  const sql = db();
  sql.exec("SAVEPOINT write_order");
  try {
    const { customerId, vehicleId } = identify(
      sql,
      data.customer,
      data.vehicle,
      data.plate,
    );
    const extras = [
      customerId,
      vehicleId,
      data.mileage ?? null,
      data.supplied ?? "",
      data.belongings ?? "",
    ];
    if (id) {
      const row = sql
        .prepare(
          "UPDATE orders SET vehicle=?,plate=?,customer=?,service=?,notes=?,status=?,due=?,cents=?,customerId=?,vehicleId=?,mileage=?,supplied=?,belongings=? WHERE id=? AND status <> 'Wydane'",
        )
        .run(...values(data), ...extras, id);
      if (!row.changes) throw new Error("Zlecenie jest zamknięte.");
    } else {
      const row = sql
        .prepare(
          "INSERT INTO orders(vehicle,plate,customer,service,notes,status,due,cents,customerId,vehicleId,mileage,supplied,belongings,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        )
        .run(...values(data), ...extras, created);
      id = Number(row.lastInsertRowid);
    }
    const result = getOrder(id);
    sql.exec("RELEASE write_order");
    return result;
  } catch (error) {
    sql.exec("ROLLBACK TO write_order; RELEASE write_order");
    throw error;
  }
}
export const orderSorts = {
  newest: "id DESC",
  "price-asc": "cents ASC, id DESC",
  "price-desc": "cents DESC, id DESC",
  "created-asc": "created ASC, id ASC",
  "created-desc": "created DESC, id DESC",
  "due-asc": "due ASC, id DESC",
  "due-desc": "due DESC, id DESC",
};
const pastPickup = "status <> 'Wydane' AND due < ?";
export function listOrders(
  q,
  status,
  page,
  size,
  sort = "newest",
  overdue = false,
) {
  let where =
    " WHERE (?='' OR status=?) AND instr(fold_pl(vehicle||' '||plate||' '||customer||' '||service||' '||printf('PL-%04d',id)),fold_pl(?))>0";
  const args = [status, status, q];
  if (overdue) {
    where += " AND " + pastPickup;
    args.push(dayKey());
  }
  const total = db()
    .prepare("SELECT count(*) AS n FROM orders" + where)
    .get(...args).n;
  const items = db()
    .prepare(
      "SELECT * FROM orders" +
        where +
        " ORDER BY " +
        orderSorts[sort] +
        " LIMIT ? OFFSET ?",
    )
    .all(...args, size, (page - 1) * size);
  return { items, total, page, size };
}
export function settings(login) {
  const account = db()
    .prepare(
      "SELECT COALESCE(display_name,login) AS name FROM staff WHERE login=?",
    )
    .get(login);
  const notifications = db()
    .prepare("SELECT value FROM settings WHERE section='notifications'")
    .get();
  return {
    account,
    notifications: {
      pickup: notifications
        ? (JSON.parse(notifications.value).pickup ??
          defaultSettings.notifications.pickup)
        : defaultSettings.notifications.pickup,
    },
  };
}
export function saveSettings(section, data, login) {
  if (section === "account") {
    const name = data.name.trim();
    db()
      .prepare("UPDATE staff SET display_name=? WHERE login=?")
      .run(name, login);
    return { name };
  }
  const value = { pickup: data.pickup };
  db()
    .prepare(
      "INSERT INTO settings VALUES ('notifications',?) ON CONFLICT(section) DO UPDATE SET value=excluded.value",
    )
    .run(JSON.stringify(value));
  return value;
}
export function overview(login) {
  const counts = Object.fromEntries(statuses.map((status) => [status, 0]));
  for (const row of db()
    .prepare("SELECT status, count(*) AS n FROM orders GROUP BY status")
    .all())
    counts[row.status] = row.n;
  const today = new Date();
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(date.getDate() - 6 + i);
    const day = dayKey(date);
    return {
      day,
      count: db()
        .prepare("SELECT count(*) AS n FROM orders WHERE created=?")
        .get(day).n,
    };
  });
  return {
    counts,
    overdue: db()
      .prepare("SELECT count(*) AS n FROM orders WHERE " + pastPickup)
      .get(dayKey(today)).n,
    week,
    latest: listOrders("", "", 1, 5).items,
    settings: settings(login),
  };
}
