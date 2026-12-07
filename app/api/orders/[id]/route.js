import { employeeOnly } from "@/lib/auth";
import { db, getOrder, updateOrder } from "@/lib/db";
import { orderErrors } from "@/lib/model";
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
  if (!getOrder(id)) return missing();
  const errors = orderErrors(data);
  if (Object.keys(errors).length) return invalidFields(errors);
  const updated = updateOrder(id, data);
  return updated ? json(updated) : missing();
}
async function handleDELETE(_, ctx) {
  const result = db()
    .prepare("DELETE FROM orders WHERE id=?")
    .run(await orderId(ctx));
  return result.changes ? new Response(null, { status: 204 }) : missing();
}

export const GET = employeeOnly(handleGET);

export const PUT = employeeOnly(handlePUT);

export const DELETE = employeeOnly(handleDELETE);
