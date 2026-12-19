import { startSession, endSession } from "@/lib/auth";
import {
  activateAdmin,
  checkPassword,
  hasAccounts,
  validPassword,
} from "@/lib/accounts";
import { json, readBody, invalidBody } from "@/lib/http";

export async function POST(request) {
  const data = await readBody(request);
  if (!data) return invalidBody();
  const { password } = data;
  const setup = data.setup === true;
  const login = setup ? "admin" : data.login;
  if (typeof password !== "string" || password.length > 128 || !password)
    return json({ error: "Podaj hasło (maksymalnie 128 znaków)." }, 400);
  if (setup) {
    if (hasAccounts())
      return json(
        { error: "Konto już istnieje. Odśwież stronę i zaloguj się." },
        409,
      );
    if (!validPassword(password))
      return json(
        { error: "Ustaw hasło o długości co najmniej 10 znaków." },
        400,
      );
    if (!(await activateAdmin(password)))
      return json({ error: "Konto zostało już skonfigurowane." }, 409);
  }
  const { status, hash } = await checkPassword(login, password);
  if (status === 429)
    return json({ error: "Zbyt wiele prób. Spróbuj ponownie za minutę." }, 429);
  if (
    status !== 200 ||
    !(await startSession(
      new URL(request.url).protocol === "https:",
      login,
      hash,
    ))
  )
    return json({ error: "Niepoprawny login lub hasło." }, 401);
  return json({ login });
}
export async function DELETE() {
  await endSession();
  return new Response(null, { status: 204 });
}
