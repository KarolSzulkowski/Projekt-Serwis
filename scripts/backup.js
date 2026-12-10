import { DatabaseSync } from "node:sqlite";
import { mkdirSync, existsSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { randomUUID } from "node:crypto";

const source = resolve(process.env.DATABASE_PATH || "./data/pitlane.sqlite");
const output = resolve(
  process.argv[2] ||
    join(
      dirname(source),
      "backups",
      "pitlane-" +
        new Date().toISOString().replaceAll(":", "-") +
        "-" +
        randomUUID().slice(0, 8) +
        ".sqlite",
    ),
);
if (existsSync(output))
  throw Error("Plik docelowy już istnieje. Wybierz nową nazwę.");
mkdirSync(dirname(output), { recursive: true });
const original = new DatabaseSync(source, { readOnly: true });
try {
  original.exec("PRAGMA busy_timeout=10000");
  original.prepare("VACUUM INTO ?").run(output);
} finally {
  original.close();
}
const copy = new DatabaseSync(output, { readOnly: true });
try {
  if (copy.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
    throw Error("Kopia nie przeszła kontroli spójności.");
  console.log("Zapisano i sprawdzono kopię SQLite:", output);
} finally {
  copy.close();
}
