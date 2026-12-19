import { employeeOnly } from "@/lib/auth";
import { checkPassword, hashPassword, validPassword } from "@/lib/accounts";
import { db } from "@/lib/db";
import { transaction } from "@/lib/workshop-schema";
import { json, invalidBody, invalidFields, readBody } from "@/lib/http";

export const PUT = employeeOnly(async (request, ctx, { login }, id) => {
  const data = await readBody(request);
  if (!data) return invalidBody();
  if (
    Object.keys(data).some(
      (key) => !["currentPassword", "newPassword"].includes(key),
    )
  )
    return json({ error: "Podaj tylko obecne i nowe hasło." }, 400);
  const { currentPassword, newPassword } = data;
  if (!validPassword(newPassword))
    return invalidFields({
      newPassword: "Hasło musi mieć od 10 do 128 znaków.",
    });
  if (newPassword === currentPassword)
    return invalidFields({
      newPassword: "Wybierz inne hasło niż dotychczasowe.",
    });
  const checked = await checkPassword(login, currentPassword);
  if (checked.status === 429)
    return json({ error: "Zbyt wiele prób. Spróbuj ponownie za minutę." }, 429);
  if (checked.status !== 200)
    return invalidFields({
      currentPassword: "Obecne hasło jest nieprawidłowe.",
    });
  const { salt, hash } = await hashPassword(newPassword);
  const sql = db();
  return transaction(sql, () => {
    const updated = sql
      .prepare(
        `UPDATE staff SET salt=?,password_hash=?,failures=0,cooldown=0
      WHERE login=? AND password_hash=? AND blocked=0
      AND EXISTS(SELECT 1 FROM sessions WHERE digest=? AND expires>? AND login=staff.login)`,
      )
      .run(salt, hash, login, checked.hash, id, Date.now());
    if (!updated.changes) return json({ error: "Zaloguj się ponownie." }, 401);
    sql
      .prepare("DELETE FROM sessions WHERE login=? AND digest<>?")
      .run(login, id);
    return json({ ok: true });
  });
});
