import {
  hasEmployee,
  registerEmployee,
  verifyEmployee,
  startSession,
  endSession,
} from "@/lib/auth";
import { json, readBody, invalidBody } from "@/lib/http";

export async function POST(request) {
  const data = await readBody(request);
  if (!data) return invalidBody();
  const { password, login } = data;
  if (typeof password !== "string" || password.length > 128 || !password)
    return json({ error: "Podaj hasło (maksymalnie 128 znaków)." }, 400);
  if (data.setup === true) {
    if (hasEmployee())
      return json(
        { error: "Konto już istnieje. Odśwież stronę i zaloguj się." },
        409,
      );
    if (password.length < 10)
      return json(
        { error: "Ustaw hasło o długości co najmniej 10 znaków." },
        400,
      );
    if (!(await registerEmployee(password)))
      return json({ error: "Konto zostało już skonfigurowane." }, 409);
  } else {
    const status = await verifyEmployee(login, password);
    if (status !== 200)
      return json(
        {
          error:
            status === 429
              ? "Zbyt wiele prób. Spróbuj ponownie za minutę."
              : "Niepoprawny login lub hasło.",
        },
        status,
      );
  }
  const identity = data.setup === true ? "pracownik" : login;
  await startSession(new URL(request.url).protocol === "https:", identity);
  return json({ login: identity });
}
export async function DELETE() {
  await endSession();
  return new Response(null, { status: 204 });
}
