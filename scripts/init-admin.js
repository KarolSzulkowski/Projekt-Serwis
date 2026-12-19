import { randomBytes } from "node:crypto";
import { db } from "../lib/db.js";
import { hashPassword } from "../lib/accounts.js";

// Jednorazowe uzupełnienie starszej bazy bez administratora, tylko lokalnie.
const password = randomBytes(18).toString("base64url");
const { salt, hash } = await hashPassword(password);
const result = db()
  .prepare(
    `INSERT INTO staff(login,role,salt,password_hash)
  SELECT 'admin','admin',?,? WHERE EXISTS(SELECT 1 FROM staff)
  AND NOT EXISTS(SELECT 1 FROM staff WHERE role='admin' OR login='admin')`,
  )
  .run(salt, hash);
if (result.changes) {
  console.log("Utworzono konto admin. Hasło początkowe:", password);
  console.log("Po zalogowaniu zmień je w Ustawieniach w sekcji Hasło.");
} else {
  console.log(
    "Bez zmian. Polecenie jest przeznaczone tylko dla starszych baz bez konta administratora.",
  );
}
