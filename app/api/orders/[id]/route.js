import { mayAdvise } from "@/lib/roles";
import { employeeOnly, advisorOnly, currentStaff } from "@/lib/auth";
import { db, getOrder, updateOrder } from "@/lib/db";
import { orderErrors, statuses } from "@/lib/model";
import {
  orderId,
  missing,
  readBody,
  invalidBody,
  invalidFields,
  json,
} from "@/lib/http";
export const dynamic = "force-dynamic";
async function handleGET(_, ctx) {
  const order = getOrder(await orderId(ctx));
  return order ? json(order) : missing();
}
async function handlePUT(req, ctx) {
  const id = await orderId(ctx);
  const data = await readBody(req);
  if (!data) return invalidBody();
  const before = getOrder(id);
  if (!before) return missing();
  if (before.status === "Wydane")
    return json({ error: "Zamknięte zlecenie jest tylko do odczytu." }, 409);
  if (data.status === "Wydane")
    return json({ error: "Zatwierdź wydanie na karcie zlecenia." }, 409);
  for (const key of ["mileage", "supplied", "belongings"])
    if (data[key] === undefined) data[key] = before[key];
  const errors = orderErrors(data);
  if (Object.keys(errors).length) return invalidFields(errors);
  const updated = updateOrder(id, data);
  return updated ? json(updated) : missing();
}
async function handleDELETE(_, ctx) {
  const id = await orderId(ctx);
  const result = db()
    .prepare(
      `DELETE FROM orders WHERE id=? AND status<>'Wydane' AND NOT EXISTS(SELECT 1 FROM visits WHERE orderId=orders.id) AND NOT EXISTS(SELECT 1 FROM movements WHERE orderId=orders.id) AND NOT EXISTS(SELECT 1 FROM decisions WHERE orderId=orders.id)`,
    )
    .run(id);
  if (!result.changes && getOrder(id))
    return json(
      {
        error:
          "Zlecenie zamknięte lub powiązane z wizytą, decyzją albo ruchem magazynowym musi pozostać w historii.",
      },
      409,
    );
  return result.changes ? new Response(null, { status: 204 }) : missing();
}
async function handlePATCH(req, ctx) {
  const id = await orderId(ctx);
  const data = await readBody(req);
  if (!data) return invalidBody();
  if (data.status === "Wydane" && !mayAdvise((await currentStaff())?.role))
    return json({ error: "Tylko doradca może zatwierdzić wydanie." }, 403);
  const step = statuses.indexOf(data.status);
  if (step < 1) return json({ error: "Wybierz kolejny status naprawy." }, 400);
  const updated = db()
    .prepare("UPDATE orders SET status=? WHERE id=? AND status=? RETURNING *")
    .get(data.status, id, statuses[step - 1]);
  if (updated) return json(updated);
  return getOrder(id)
    ? json(
        { error: "Status zlecenia już się zmienił. Sprawdź aktualny etap." },
        409,
      )
    : missing();
}

export const GET = employeeOnly(handleGET);
export const PATCH = employeeOnly(handlePATCH);

export const PUT = advisorOnly(handlePUT);

export const DELETE = advisorOnly(handleDELETE);
