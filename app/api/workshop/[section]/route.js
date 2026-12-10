import { mayAdvise } from "@/lib/roles";
import { employeeOnly, currentStaff, addMechanic } from "@/lib/auth";
import { db } from "@/lib/db";
import { dayKey } from "@/lib/model";
import { json, readBody, invalidBody, missing } from "@/lib/http";
import {
  calendar,
  directory,
  stock,
  ledger,
  orderSheet,
  repairHistory,
  changeWorkshop,
  WorkshopError,
} from "@/lib/workshop";
async function get(req, ctx) {
  const { section } = await ctx.params,
    q = new URL(req.url).searchParams;
  try {
    switch (section) {
      case "directory":
        return json(directory());
      case "history":
        return json(
          repairHistory(Number(q.get("id")), q.get("by") === "customer"),
        );
      case "calendar":
        return json(calendar(q.get("day") ?? dayKey()));
      case "stock":
        return json({ parts: stock(), movements: ledger() });
      case "sheet":
        return json(orderSheet(Number(q.get("id"))));
      case "team":
        return mayAdvise((await currentStaff())?.role)
          ? json(
              db()
                .prepare(
                  "SELECT login FROM mechanics WHERE role='mechanic' ORDER BY login",
                )
                .all(),
            )
          : json({ error: "Wymagane uprawnienia doradcy." }, 403);
      default:
        return missing();
    }
  } catch (e) {
    if (e instanceof WorkshopError) return json({ error: e.message }, e.status);
    throw e;
  }
}
async function post(req, ctx) {
  const { section } = await ctx.params,
    d = await readBody(req);
  if (!d) return invalidBody();
  const staff = await currentStaff();
  if (!staff) return json({ error: "Zaloguj się do warsztatu." }, 401);
  if (section === "team") {
    if (!mayAdvise(staff.role))
      return json({ error: "Wymagane uprawnienia doradcy." }, 403);
    if (
      typeof d.login !== "string" ||
      !/^[a-z0-9._-]{3,40}$/.test(d.login) ||
      ["pracownik", "admin"].includes(d.login) ||
      typeof d.password !== "string" ||
      d.password.length < 10 ||
      d.password.length > 128
    )
      return json(
        {
          error:
            "Podaj login mechanika (3–40 małych liter, cyfr, kropek, myślników lub podkreśleń) i hasło od 10 do 128 znaków.",
        },
        400,
      );
    return (await addMechanic(d.login, d.password))
      ? json({ ok: true }, 201)
      : json({ error: "Ten login jest już zajęty." }, 409);
  }
  try {
    return json(changeWorkshop(section, d, staff.role));
  } catch (e) {
    if (e instanceof WorkshopError) return json({ error: e.message }, e.status);
    throw e;
  }
}
export const GET = employeeOnly(get);
export const POST = employeeOnly(post);
