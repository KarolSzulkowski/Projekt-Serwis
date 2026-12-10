import { employeeOnly, advisorOnly } from "@/lib/auth";
import { createOrder, listOrders, orderSorts } from "@/lib/db";
import { orderErrors, statuses } from "@/lib/model";
import { readBody, json, invalidBody, invalidFields } from "@/lib/http";
export const dynamic = "force-dynamic";
function handleGET(request) {
  const p = new URL(request.url).searchParams;
  const status = p.get("status") || "";
  const overdue = p.get("overdue") ?? "0";
  if (!["0", "1"].includes(overdue))
    return json({ error: "Niepoprawny filtr terminu odbioru." }, 400);
  const sort = p.get("sort") ?? "newest";
  if (!Object.hasOwn(orderSorts, sort))
    return json({ error: "Nieznany porządek sortowania." }, 400);
  const page = Number(p.get("page") ?? 1),
    size = Number(p.get("size") ?? 10);
  if (
    (status && !statuses.includes(status)) ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > 1000000 ||
    !Number.isInteger(size) ||
    size < 1 ||
    size > 100
  )
    return json({ error: "Niepoprawny status lub zakres strony." }, 400);
  return json(
    listOrders(
      (p.get("q") || "").trim(),
      status,
      page,
      size,
      sort,
      overdue === "1",
    ),
  );
}
async function handlePOST(request) {
  const data = await readBody(request);
  if (!data) return invalidBody();
  const errors = orderErrors(data);
  if (Object.keys(errors).length) return invalidFields(errors);
  const order = createOrder(data);
  return Response.json(order, {
    status: 201,
    headers: { Location: "/api/orders/" + order.id },
  });
}

export const GET = employeeOnly(handleGET);

export const POST = advisorOnly(handlePOST);
