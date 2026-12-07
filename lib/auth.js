import { cookies } from "next/headers";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { db } from "./db";
import { json } from "./http";

const derive = promisify(scrypt);
const cookieName = "pitlane_session";
const lifetime = 8 * 60 * 60;
const digest = (value) => createHash("sha256").update(value).digest("hex");
export const hasEmployee = () =>
  Boolean(db().prepare("SELECT 1 FROM employee WHERE id=1").get());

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
  const user = db().prepare("SELECT * FROM employee WHERE id=1").get();
  if (!user || login !== "pracownik") return 401;
  if (user.cooldown > Date.now()) return 429;
  const key = await derive(password, user.salt, 64);
  if (!timingSafeEqual(key, Buffer.from(user.password_hash, "hex"))) {
    db()
      .prepare(
        "UPDATE employee SET failures=(failures+1)%5, cooldown=CASE WHEN failures>=4 THEN ? ELSE cooldown END WHERE id=1",
      )
      .run(Date.now() + 60_000);
    return 401;
  }
  db().prepare("UPDATE employee SET failures=0,cooldown=0 WHERE id=1").run();
  return 200;
}
export async function startSession(secure) {
  const token = randomBytes(32).toString("hex");
  db().prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
  db()
    .prepare("INSERT INTO sessions(digest,expires) VALUES(?,?)")
    .run(digest(token), Date.now() + lifetime * 1000);
  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: lifetime,
  });
}
export async function signedIn() {
  const token = (await cookies()).get(cookieName)?.value;
  return Boolean(
    token &&
    db()
      .prepare("SELECT 1 FROM sessions WHERE digest=? AND expires>?")
      .get(digest(token), Date.now()),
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
