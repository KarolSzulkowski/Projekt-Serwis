import { mayAdvise, mayManageStaff } from "./roles.js";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { db } from "./db";
import { transaction } from "./workshop-schema";
import { json } from "./http";

const cookieName = "pitlane_session";
const lifetime = 8 * 60 * 60;
const digest = (value) => createHash("sha256").update(value).digest("hex");
const unauthorized = () =>
  json({ error: "Zaloguj się na konto pracownika." }, 401);

export async function startSession(secure, login, passwordHash) {
  const token = randomBytes(32).toString("hex");
  db().prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
  const created = db()
    .prepare(
      `INSERT INTO sessions(digest,expires,login)
      SELECT ?,?,login FROM staff WHERE login=? AND blocked=0 AND password_hash=?`,
    )
    .run(digest(token), Date.now() + lifetime * 1000, login, passwordHash);
  if (!created.changes) return false;
  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: lifetime,
  });
  return true;
}

async function sessionId() {
  const token = (await cookies()).get(cookieName)?.value;
  return token && digest(token);
}
function lookup(id) {
  if (!id) return null;
  return (
    db()
      .prepare(
        `SELECT u.login,u.role FROM sessions s JOIN staff u ON u.login=s.login
       WHERE s.digest=? AND s.expires>? AND u.blocked=0`,
      )
      .get(id, Date.now()) ?? null
  );
}
export async function currentStaff() {
  return lookup(await sessionId());
}
export const signedIn = async () => Boolean(await currentStaff());

export async function endSession() {
  const id = await sessionId();
  if (id) db().prepare("DELETE FROM sessions WHERE digest=?").run(id);
  (await cookies()).delete(cookieName);
}

export function employeeOnly(handler) {
  return async (request, ctx) => {
    const id = await sessionId();
    const staff = lookup(id);
    return staff ? handler(request, ctx, staff, id) : unauthorized();
  };
}
export function advisorOnly(handler) {
  return employeeOnly((req, ctx, staff) =>
    mayAdvise(staff.role)
      ? handler(req, ctx, staff)
      : json({ error: "Wymagane uprawnienia doradcy." }, 403),
  );
}
const adminRequired = () =>
  json({ error: "Wymagane uprawnienia administratora." }, 403);
export function adminOnly(handler) {
  return employeeOnly((req, ctx, staff, id) =>
    mayManageStaff(staff.role) ? handler(req, ctx, staff, id) : adminRequired(),
  );
}

// Po odczycie żądania i obliczeniu skrótu uprawnienia mogły już się zmienić.
export function updateAsAdmin(id, work) {
  return transaction(db(), () => {
    const staff = lookup(id);
    if (!staff) return unauthorized();
    return mayManageStaff(staff.role)
      ? work(db(), staff.login)
      : adminRequired();
  });
}
