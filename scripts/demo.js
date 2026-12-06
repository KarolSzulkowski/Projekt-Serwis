import { db, createOrder } from "../lib/db.js";
import { statuses, dayKey } from "../lib/model.js";
const samples = [
  [
    "Honda Civic",
    "WX 6182P",
    "Piotr Lis",
    "Okresowy przegląd techniczny",
    3,
    420,
  ],
  ["Mazda 3", "WA 7381K", "Alicja Nowak", "Serwis klimatyzacji", 3, 350],
  ["Ford Focus", "WK 2174T", "Adam Kulik", "Wymiana rozrządu", 2, 1650],
  [
    "Audi A4 Avant",
    "WB 5418S",
    "Ewa Tomasik",
    "Regeneracja alternatora",
    1,
    820,
  ],
  ["Volvo V60", "WE 4189X", "Jan Wilk", "Wymiana poduszek silnika", 1, 980],
  ["Škoda Octavia", "WI 3186A", "Anna Kot", "Wymiana oleju i filtrów", 2, 480],
  [
    "Toyota Corolla",
    "WZ 9814F",
    "Marek Baran",
    "Diagnostyka czujnika ABS",
    0,
    240,
  ],
  [
    "Renault Clio",
    "WL 3781C",
    "Robert Nowak",
    "Wymiana klocków hamulcowych",
    3,
    430,
  ],
  [
    "BMW 320d Touring",
    "WA 6142H",
    "Ewa Maj",
    "Drgania kierownicy przy hamowaniu po rozgrzaniu układu — kontrola bicia tarcz przedniej osi i prowadnic zacisków",
    1,
    780,
  ],
  [
    "Volkswagen Golf VII",
    "WX 2973L",
    "Iga Lis",
    "Przegląd układu chłodzenia",
    0,
    320,
  ],
  [
    "Porsche 911 Carrera",
    "WE 911PA",
    "Jan Kowal",
    "Serwis olejowy PDK",
    1,
    1480,
  ],
  ["Volvo XC60", "WI 8064M", "Julia Bąk", "Diagnostyka zawieszenia", 2, 560],
];
const offsets = [-6, -5, -5, -4, -3, -3, -2, -2, -2, -1, 0, 0];
function dateAt(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return dayKey(date);
}
const sql = db();
sql.exec("BEGIN IMMEDIATE");
try {
  if (!sql.prepare("SELECT count(*) AS n FROM orders").get().n) {
    samples.forEach(([vehicle, plate, customer, service, state, cost], i) =>
      createOrder(
        {
          vehicle,
          plate,
          customer,
          service,
          status: statuses[state],
          notes: "",
          cents: cost * 100,
          due: dateAt(Math.max(offsets[i] + 2, 0)),
        },
        dateAt(offsets[i]),
      ),
    );
    console.log("Dodano 12 fikcyjnych zleceń.");
  } else console.log("Baza zawiera zlecenia. Pominięto import.");
  sql.exec("COMMIT");
} catch (error) {
  sql.exec("ROLLBACK");
  throw error;
}
