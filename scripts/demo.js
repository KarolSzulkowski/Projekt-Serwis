import { db, createOrder } from "../lib/db.js";
import { statuses, dayKey } from "../lib/model.js";
import { seedWorkshop, seedDemoAdmin } from "./presentation.js";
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
    "BMW Seria 3",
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
// Kwota w złotych, dzień przyjęcia i dzień odbioru względem daty importu.
const additional = [
  [
    "Opel Astra",
    "WX 5101P",
    "Adam Król",
    "Wymiana płynu chłodniczego",
    3,
    260,
    -6,
    -3,
  ],
  [
    "Kia Ceed",
    "WA 5202K",
    "Marta Lis",
    "Wymiana tarcz i klocków przedniej osi",
    2,
    940,
    -5,
    -1,
  ],
  [
    "Škoda Fabia",
    "WE 5303F",
    "Kamil Maj",
    "Kontrola luzów zawieszenia",
    1,
    150,
    -4,
    -1,
  ],
  [
    "Hyundai Tucson",
    "WI 5404T",
    "Maria Wilk",
    "Serwis klimatyzacji",
    2,
    390,
    -3,
    0,
  ],
  [
    "Fiat Panda",
    "WB 5505N",
    "Paweł Kot",
    "Wymiana akumulatora",
    3,
    440,
    -3,
    -1,
  ],
  [
    "Peugeot 308",
    "WZ 5606S",
    "Anna Michalak",
    "Diagnostyka układu wtryskowego",
    1,
    320,
    -3,
    1,
  ],
  [
    "Dacia Duster",
    "WK 5707D",
    "Piotr Kowal",
    "Wymiana oleju w skrzyni manualnej",
    2,
    340,
    -2,
    0,
  ],
  [
    "Nissan Qashqai",
    "WL 5808Q",
    "Emilia Baran",
    "Kontrola geometrii kół",
    0,
    210,
    -2,
    1,
  ],
  ["SEAT Leon", "WX 5909L", "Jakub Gaj", "Wymiana łożyska koła", 1, 580, -2, 2],
  [
    "Toyota Yaris",
    "WA 6010Y",
    "Ola Zając",
    "Przegląd układu hamulcowego",
    0,
    170,
    -1,
    1,
  ],
  [
    "Mazda CX-5",
    "WE 6111C",
    "Igor Nowak",
    "Wymiana filtra kabinowego",
    2,
    130,
    -1,
    0,
  ],
  [
    "Suzuki Vitara",
    "WI 6212V",
    "Irena Dudek",
    "Wymiana świec zapłonowych",
    0,
    360,
    0,
    2,
  ],
  [
    "Volvo XC90",
    "WB 6313X",
    "Jan Wrona",
    "Kontrola napędu i wymiana oleju",
    1,
    980,
    -4,
    -2,
  ],
  [
    "Ford Fiesta",
    "WZ 6414J",
    "Julia Wójcik",
    "Diagnostyka ładowania akumulatora",
    0,
    180,
    0,
    1,
  ],
  [
    "Renault Megane",
    "WK 6515M",
    "Tomasz Mazur",
    "Wymiana przednich amortyzatorów",
    1,
    1120,
    -3,
    -1,
  ],
];
function dateAt(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return dayKey(date);
}
const sql = db();
sql.exec("BEGIN IMMEDIATE");
try {
  sql.exec("CREATE TABLE IF NOT EXISTS demo_imports (batch TEXT PRIMARY KEY)");
  const firstImport = sql
    .prepare(
      "INSERT INTO demo_imports(batch) VALUES (?) ON CONFLICT DO NOTHING",
    )
    .run("warsztat-27").changes;
  let count = 0;
  if (firstImport) {
    const starter = sql.prepare("SELECT 1 FROM orders LIMIT 1").get()
      ? []
      : samples.map((row, i) => [
          ...row,
          offsets[i],
          Math.max(offsets[i] + 2, 0),
        ]);
    for (const [
      vehicle,
      plate,
      customer,
      service,
      state,
      cost,
      received,
      pickup,
    ] of [...starter, ...additional]) {
      createOrder(
        {
          vehicle,
          plate,
          customer,
          service,
          status: statuses[state],
          notes: "",
          cents: cost * 100,
          due: dateAt(pickup),
        },
        dateAt(received),
      );
      count++;
    }
  }
  const imported = seedWorkshop(sql, dateAt, [...samples, ...additional]);
  if (process.argv.includes("--presentation")) seedDemoAdmin(sql);
  sql.exec("COMMIT");
  console.log(
    "Dodane części:",
    imported.parts,
    "· rezerwacje:",
    imported.visits,
  );
  console.log("Liczba dodanych przykładowych zleceń:", count);
} catch (error) {
  sql.exec("ROLLBACK");
  throw error;
}
