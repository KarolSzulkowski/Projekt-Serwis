import { db, createOrder, getOrder } from "./db.js";
import { identify, transaction } from "./workshop-schema.js";
import { validDay, dayKey } from "./model.js";
export class WorkshopError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
const reject = (message, status) => {
  throw new WorkshopError(message, status);
};
function string(value, label, max = 300, min = 1) {
  if (
    typeof value !== "string" ||
    value.trim().length < min ||
    value.trim().length > max
  )
    reject(
      "Sprawdź pole „" + label + "” (od " + min + " do " + max + " znaków).",
    );
  return value.trim();
}
function integer(value, label, max = 99999999, min = 1) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    reject("Sprawdź pole „" + label + "” (od " + min + " do " + max + ").");
  return value;
}
function date(value) {
  if (!validDay(value)) reject("Podaj poprawną datę.");
  return value;
}
function openOrder(id) {
  const order = getOrder(integer(id, "Zlecenie"));
  if (!order) reject("Nie znaleziono zlecenia.", 404);
  if (order.status === "Wydane")
    reject("Zamknięte zlecenie jest tylko do odczytu.", 409);
  return order;
}
const netStock =
  "COALESCE(SUM(CASE WHEN m.kind='wydanie' THEN -m.qty ELSE m.qty END),0)";
export function stock() {
  return db()
    .prepare(
      "SELECT p.*, " +
        netStock +
        " AS quantity FROM parts p LEFT JOIN movements m ON m.partId=p.id GROUP BY p.id ORDER BY p.name,p.sku",
    )
    .all();
}
export function orderSheet(id) {
  const sql = db();
  if (!getOrder(id)) reject("Nie znaleziono zlecenia.", 404);
  return {
    decisions: sql
      .prepare("SELECT * FROM decisions WHERE orderId=? ORDER BY id DESC")
      .all(id),
    parts: sql
      .prepare(
        `SELECT p.id,p.name,p.sku,p.cents,SUM(CASE WHEN m.kind='wydanie' THEN qty ELSE -qty END) AS qty FROM movements m JOIN parts p ON p.id=m.partId WHERE orderId=? GROUP BY p.id ORDER BY p.name`,
      )
      .all(id),
  };
}
export function directory() {
  const sql = db();
  return {
    associations: sql
      .prepare("SELECT customerId,vehicleId FROM customer_vehicles")
      .all(),
    customers: sql
      .prepare("SELECT id,name,contact FROM customers ORDER BY name")
      .all(),
    vehicles: sql
      .prepare("SELECT id,model,plate FROM vehicles ORDER BY model,plate")
      .all(),
  };
}
const visitQuery = `SELECT r.*, b.name AS bay,c.name AS customer,v.model AS vehicle,v.plate FROM visits r JOIN bays b ON r.bayId=b.id JOIN customers c ON c.id=r.customerId JOIN vehicles v ON v.id=r.vehicleId`;
export function calendar(day) {
  return {
    bays: db().prepare("SELECT * FROM bays ORDER BY id").all(),
    visits: db()
      .prepare(visitQuery + " WHERE day=? ORDER BY start,bayId")
      .all(date(day)),
  };
}
export function repairHistory(id, byCustomer = false) {
  const column = byCustomer ? "customerId" : "vehicleId";
  return db()
    .prepare(
      "SELECT id,created,customer,plate,mileage,service,status,cents FROM orders WHERE " +
        column +
        "=? ORDER BY created DESC,id DESC",
    )
    .all(id);
}
export function ledger() {
  return db()
    .prepare(
      "SELECT m.*,p.sku,p.name,d.supplier,d.reference FROM movements m JOIN parts p ON p.id=m.partId LEFT JOIN deliveries d ON d.id=m.deliveryId ORDER BY m.id DESC LIMIT 100",
    )
    .all();
}
function recordMovement(d) {
  const sql = db(),
    partId = integer(d.partId, "Część"),
    qty = integer(d.qty, "Ilość", 99999);
  const part = sql.prepare("SELECT id FROM parts WHERE id=?").get(partId);
  if (!part) reject("Nie znaleziono części.", 404);
  if (!["dostawa", "wydanie", "zwrot"].includes(d.kind))
    reject("Niepoprawny typ ruchu.");
  const orderId = d.kind === "dostawa" ? null : openOrder(d.orderId).id;
  if (
    d.kind === "wydanie" &&
    qty >
      sql
        .prepare("SELECT " + netStock + " AS n FROM movements m WHERE partId=?")
        .get(partId).n
  )
    reject("Ilość przekracza dostępny stan.", 409);
  if (d.kind === "zwrot") {
    const issued = sql
      .prepare(
        "SELECT COALESCE(SUM(CASE WHEN kind='wydanie' THEN qty ELSE -qty END),0) AS n FROM movements WHERE partId=? AND orderId=?",
      )
      .get(partId, orderId).n;
    if (qty > issued)
      reject("Ilość zwrotu przekracza wydanie do tego zlecenia.", 409);
  }
  sql
    .prepare(
      "INSERT INTO movements(partId,orderId,kind,qty,day) VALUES(?,?,?,?,?)",
    )
    .run(partId, orderId, d.kind, qty, dayKey());
}
function schedule(d) {
  const sql = db(),
    bay = integer(d.bayId, "Stanowisko");
  if (!sql.prepare("SELECT id FROM bays WHERE id=?").get(bay))
    reject("Nieznane stanowisko.");
  date(d.day);
  if (
    ![d.start, d.end].every(
      (v) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
    ) ||
    d.start >= d.end
  )
    reject("Koniec wizyty musi przypadać po jej początku w tym samym dniu.");
  const id = d.id == null ? 0 : integer(d.id, "Rezerwacja");
  if (
    sql
      .prepare(
        "SELECT id FROM visits WHERE bayId=? AND day=? AND cancelled=0 AND id<>? AND start<? AND end>?",
      )
      .get(bay, d.day, id, d.end, d.start)
  )
    reject("Stanowisko jest już zajęte w tym czasie.", 409);
  if (id) {
    if (
      !sql
        .prepare(
          "UPDATE visits SET bayId=?,day=?,start=?,end=? WHERE id=? AND cancelled=0 AND orderId IS NULL",
        )
        .run(bay, d.day, d.start, d.end, id).changes
    )
      reject("Wizyta nie jest już dostępna do przełożenia.", 409);
  } else {
    const { customerId, vehicleId } = identify(
      sql,
      string(d.customer, "Klient", 100, 2),
      string(d.vehicle, "Pojazd", 80, 2),
      string(d.plate, "Rejestracja", 16, 2),
    );
    sql
      .prepare(
        "INSERT INTO visits(bayId,customerId,vehicleId,day,start,end,reason) VALUES(?,?,?,?,?,?,?)",
      )
      .run(
        bay,
        customerId,
        vehicleId,
        d.day,
        d.start,
        d.end,
        string(d.reason, "Objaw", 300, 3),
      );
  }
}
export function changeWorkshop(action, d, login) {
  const sql = db();
  if (login !== "pracownik" && !["progress", "movement"].includes(action))
    reject("Wymagane uprawnienia doradcy.", 403);
  return transaction(sql, () => {
    switch (action) {
      case "profile": {
        const name = string(d.customer, "Klient", 100, 2),
          vehicle = string(d.vehicle, "Pojazd", 80, 2),
          plate = string(d.plate, "Rejestracja", 16, 2);
        const ids = identify(sql, name, vehicle, plate);
        if (d.contact)
          sql
            .prepare("UPDATE customers SET contact=? WHERE id=?")
            .run(string(d.contact, "Kontakt", 120), ids.customerId);
        return ids;
      }
      case "bay": {
        const name = string(d.name, "Stanowisko", 50);
        if (
          !sql
            .prepare(
              "INSERT INTO bays(name) VALUES(?) ON CONFLICT(name) DO NOTHING",
            )
            .run(name).changes
        )
          reject("Takie stanowisko już istnieje.", 409);
        break;
      }
      case "visit":
        schedule(d);
        break;
      case "cancel":
        if (
          !sql
            .prepare(
              "UPDATE visits SET cancelled=1 WHERE id=? AND cancelled=0 AND orderId IS NULL",
            )
            .run(integer(d.id, "Rezerwacja")).changes
        )
          reject("Nie można odwołać tej wizyty.", 409);
        break;
      case "admit": {
        const visit = sql
          .prepare(visitQuery + " WHERE r.id=? AND cancelled=0")
          .get(integer(d.id, "Rezerwacja"));
        if (!visit) reject("Wizyta jest niedostępna.", 409);
        if (visit.orderId) return { id: visit.orderId };
        const order = createOrder({
          ...visit,
          service: visit.reason,
          notes: "",
          status: "Przyjęte",
          due: date(d.due),
          cents: 0,
          mileage: integer(d.mileage, "Przebieg", 9999999, 0),
        });
        sql
          .prepare("UPDATE visits SET orderId=? WHERE id=?")
          .run(order.id, visit.id);
        return { id: order.id };
      }
      case "part": {
        const sku = string(d.sku, "Numer katalogowy", 80).toUpperCase();
        if (
          !sql
            .prepare(
              "INSERT INTO parts(sku,name,cents) VALUES(?,?,?) ON CONFLICT(sku) DO NOTHING",
            )
            .run(
              sku,
              string(d.name, "Nazwa części", 120),
              integer(d.cents, "Cena", 99999999, 0),
            ).changes
        )
          reject("Ten numer katalogowy już istnieje.", 409);
        break;
      }
      case "delivery": {
        const supplier = string(d.supplier, "Dostawca", 120),
          ref = string(d.reference, "Numer dostawy", 80);
        const csv = string(d.lines, "Pozycje dostawy", 20000);
        const receipt = sql
          .prepare(
            "INSERT INTO deliveries(supplier,reference) VALUES(?,?) ON CONFLICT DO NOTHING",
          )
          .run(supplier, ref);
        if (!receipt.changes) reject("Ta dostawa została już przyjęta.", 409);
        for (const [i, line] of csv.split(/\r?\n/).entries()) {
          const cells = line.split(";").map((s) => s.trim());
          if (
            cells.length !== 2 ||
            !/^\d{1,5}$/.test(cells[1]) ||
            Number(cells[1]) < 1
          )
            reject(
              "Wiersz " +
                (i + 1) +
                ": podaj numer katalogowy i dodatnią ilość rozdzielone średnikiem.",
            );
          const part = sql
            .prepare("SELECT id FROM parts WHERE sku=?")
            .get(cells[0].toUpperCase());
          if (!part)
            reject(
              "Wiersz " +
                (i + 1) +
                ": nieznany numer katalogowy " +
                cells[0] +
                ".",
            );
          sql
            .prepare(
              "INSERT INTO movements(partId,kind,qty,day,deliveryId) VALUES(?,'dostawa',?,?,?)",
            )
            .run(part.id, Number(cells[1]), dayKey(), receipt.lastInsertRowid);
        }
        break;
      }
      case "movement":
        recordMovement(d);
        break;
      case "decision": {
        const o = openOrder(d.orderId);
        if (!["Akceptacja", "Odmowa", "Do decyzji"].includes(d.outcome))
          reject("Wybierz decyzję klienta.");
        sql
          .prepare(
            "INSERT INTO decisions(orderId,scope,cents,outcome,day) VALUES(?,?,?,?,?)",
          )
          .run(
            o.id,
            string(d.scope, "Zakres prac", 2000),
            integer(d.cents, "Wycena", 99999999, 0),
            d.outcome,
            date(d.day),
          );
        break;
      }
      case "progress": {
        const o = openOrder(d.orderId);
        if (typeof d.waiting !== "boolean") reject("Określ dostępność części.");
        sql
          .prepare(
            "UPDATE orders SET diagnosis=?,workDone=?,waiting=? WHERE id=?",
          )
          .run(
            string(d.diagnosis, "Diagnoza", 2000, 0),
            string(d.workDone, "Wykonane prace", 2000, 0),
            Number(d.waiting),
            o.id,
          );
        break;
      }
      default:
        reject("Nieznana operacja.", 404);
    }
    return { ok: true };
  });
}
