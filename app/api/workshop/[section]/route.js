import { employeeOnly } from "@/lib/auth";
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
      default:
        return missing();
    }
  } catch (e) {
    if (e instanceof WorkshopError) return json({ error: e.message }, e.status);
    throw e;
  }
}
async function post(req, ctx, staff) {
  const { section } = await ctx.params,
    d = await readBody(req);
  if (!d) return invalidBody();
  try {
    return json(changeWorkshop(section, d, staff.role));
  } catch (e) {
    if (e instanceof WorkshopError) return json({ error: e.message }, e.status);
    throw e;
  }
}
export const GET = employeeOnly(get);
export const POST = employeeOnly(post);
