import { mayAdvise } from "./roles.js";
import { cookies } from "next/headers";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { db } from "./db";
import { json } from "./http";

const derive = promisify(scrypt);
const cookieName = "pitlane_session";
const lifetime = 8 * 60 * 60;
const digest = (value) => createHash("sha256").update(value).digest("hex");
export const hasDemoAdmin = () =>
  Boolean(
    db()
      .prepare("SELECT 1 FROM mechanics WHERE login='admin' AND role='admin'")
      .get(),
  );
export const hasEmployee = () =>
  Boolean(db().prepare("SELECT 1 FROM employee WHERE id=1").get()) ||
  hasDemoAdmin();

export async function registerEmployee(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt, 64);
  const result = db()
    .prepare(
      "INSERT INTO employee(id,salt,password_hash) VALUES(1,?,?) ON CONFLICT(id) DO NOTHING",
    )
    .run(salt, key.toString("hex"));
  return result.changes === 1;
}
export async function verifyEmployee(login, password) {
  if (typeof login !== "string") return 401;
  const table = login === "pracownik" ? "employee" : "mechanics";
  const where = login === "pracownik" ? "id=1" : "login=?";
  const params = login === "pracownik" ? [] : [login];
  const user = db()
    .prepare("SELECT * FROM " + table + " WHERE " + where)
    .get(...params);
  if (!user) return 401;
  if (user.cooldown > Date.now()) return 429;
  const key = await derive(password, user.salt, 64);
  if (!timingSafeEqual(key, Buffer.from(user.password_hash, "hex"))) {
    db()
      .prepare(
        "UPDATE " +
          table +
          " SET failures=(failures+1)%5, cooldown=CASE WHEN failures>=4 THEN ? ELSE cooldown END WHERE " +
          where,
      )
      .run(Date.now() + 60_000, ...params);
    return 401;
  }
  db()
    .prepare("UPDATE " + table + " SET failures=0,cooldown=0 WHERE " + where)
    .run(...params);
  return 200;
}
export async function addMechanic(login, password) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt, 64);
  return db()
    .prepare(
      "INSERT INTO mechanics(login,salt,password_hash) VALUES(?,?,?) ON CONFLICT(login) DO NOTHING",
    )
    .run(login, salt, key.toString("hex")).changes;
}
export async function startSession(secure, login = "pracownik") {
  const token = randomBytes(32).toString("hex");
  db().prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
  db()
    .prepare("INSERT INTO sessions(digest,expires,login) VALUES(?,?,?)")
    .run(digest(token), Date.now() + lifetime * 1000, login);
  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: lifetime,
  });
}
export async function currentStaff() {
  const token = (await cookies()).get(cookieName)?.value;
  return (
    (token &&
      db()
        .prepare(
          "SELECT s.login, CASE WHEN s.login='pracownik' THEN 'advisor' ELSE m.role END AS role FROM sessions s LEFT JOIN mechanics m ON m.login=s.login WHERE s.digest=? AND s.expires>? AND (s.login='pracownik' OR m.role IS NOT NULL)",
        )
        .get(digest(token), Date.now())) ||
    null
  );
}
export const signedIn = async () => Boolean(await currentStaff());
export function advisorOnly(handler) {
  return employeeOnly(async (...args) =>
    mayAdvise((await currentStaff())?.role)
      ? handler(...args)
      : json({ error: "Wymagane uprawnienia doradcy." }, 403),
  );
}
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token)
    db().prepare("DELETE FROM sessions WHERE digest=?").run(digest(token));
  jar.delete(cookieName);
}
export function employeeOnly(handler) {
  return async (...args) =>
    (await signedIn())
      ? handler(...args)
      : json({ error: "Zaloguj się na konto pracownika." }, 401);
}
