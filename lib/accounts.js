import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { db } from "./db.js";

const derive = promisify(scrypt);
export const hasAccounts = () =>
  Boolean(db().prepare("SELECT 1 FROM staff LIMIT 1").get());
export const validPassword = (password) =>
  typeof password === "string" &&
  password.length >= 10 &&
  password.length <= 128;

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt, 64);
  return { salt, hash: key.toString("hex") };
}

export async function activateAdmin(password) {
  const { salt, hash } = await hashPassword(password);
  return (
    db()
      .prepare(
        `INSERT INTO staff(login,role,salt,password_hash)
     SELECT 'admin','admin',?,? WHERE NOT EXISTS (SELECT 1 FROM staff)`,
      )
      .run(salt, hash).changes === 1
  );
}

export async function checkPassword(login, password) {
  if (
    typeof login !== "string" ||
    typeof password !== "string" ||
    !password ||
    password.length > 128
  )
    return { status: 401 };
  const user = db()
    .prepare(
      "SELECT salt,password_hash,cooldown FROM staff WHERE login=? AND blocked=0",
    )
    .get(login);
  if (!user) return { status: 401 };
  if (user.cooldown > Date.now()) return { status: 429 };
  const key = await derive(password, user.salt, 64);
  if (!timingSafeEqual(key, Buffer.from(user.password_hash, "hex"))) {
    db()
      .prepare(
        `UPDATE staff SET failures=(failures+1)%5,
      cooldown=CASE WHEN failures>=4 THEN ? ELSE cooldown END
      WHERE login=? AND password_hash=? AND blocked=0`,
      )
      .run(Date.now() + 60_000, login, user.password_hash);
    return { status: 401 };
  }
  const ok = db()
    .prepare(
      "UPDATE staff SET failures=0,cooldown=0 WHERE login=? AND password_hash=? AND blocked=0",
    )
    .run(login, user.password_hash);
  return ok.changes
    ? { status: 200, hash: user.password_hash }
    : { status: 401 };
}
