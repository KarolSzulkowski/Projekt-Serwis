import { adminOnly, updateAsAdmin } from "@/lib/auth";
import { hashPassword, validPassword } from "@/lib/accounts";
import { db } from "@/lib/db";
import { json, readBody, invalidBody, missing } from "@/lib/http";
import { isRole } from "@/lib/roles";

const validLogin = (login) =>
  typeof login === "string" && /^[a-z0-9._-]{3,40}$/.test(login);
const publicAccount = ({ login, role, blocked }) => ({
  login,
  role,
  blocked: Boolean(blocked),
});

export const GET = adminOnly(() =>
  json(
    db()
      .prepare("SELECT login,role,blocked FROM staff ORDER BY blocked,login")
      .all()
      .map(publicAccount),
  ),
);

export const POST = adminOnly(async (request, ctx, staff, id) => {
  const data = await readBody(request);
  if (!data) return invalidBody();
  const { login, password, role = "mechanic" } = data;
  if (!validLogin(login))
    return json(
      {
        error:
          "Login musi mieć 3–40 znaków. Użyj małych liter a–z, cyfr, kropek, myślników lub podkreśleń.",
      },
      400,
    );
  if (!isRole(role)) return json({ error: "Wybierz rolę pracownika." }, 400);
  if (!validPassword(password))
    return json({ error: "Hasło musi mieć od 10 do 128 znaków." }, 400);
  const { salt, hash } = await hashPassword(password);
  return updateAsAdmin(id, (sql) => {
    const created = sql
      .prepare(
        `INSERT INTO staff(login,role,salt,password_hash)
      VALUES(?,?,?,?) ON CONFLICT(login) DO NOTHING`,
      )
      .run(login, role, salt, hash);
    return created.changes
      ? json({ login, role, blocked: false }, 201)
      : json({ error: "Ten login jest już zajęty." }, 409);
  });
});

export const PATCH = adminOnly(async (request, ctx, staff, id) => {
  const data = await readBody(request);
  if (!data) return invalidBody();
  const { login, role, blocked } = data;
  const changeRole = isRole(role) && blocked === undefined;
  const changeBlock = typeof blocked === "boolean" && role === undefined;
  if (
    !validLogin(login) ||
    (!changeRole && !changeBlock) ||
    Object.keys(data).length !== 2
  )
    return json(
      { error: "Podaj login i wybierz rolę albo stan blokady." },
      400,
    );
  return updateAsAdmin(id, (sql, actor) => {
    if (login === actor)
      return json(
        {
          error: "Nie możesz zmieniać własnej roli ani blokować swojego konta.",
        },
        409,
      );
    const user = sql
      .prepare("SELECT login,role,blocked FROM staff WHERE login=?")
      .get(login);
    if (!user) return missing();
    const nextRole = role ?? user.role;
    const nextBlocked = Number(blocked ?? user.blocked);
    if (user.role !== nextRole || user.blocked !== nextBlocked) {
      sql
        .prepare("UPDATE staff SET role=?,blocked=? WHERE login=?")
        .run(nextRole, nextBlocked, login);
      sql.prepare("DELETE FROM sessions WHERE login=?").run(login);
    }
    return json(publicAccount({ login, role: nextRole, blocked: nextBlocked }));
  });
});
