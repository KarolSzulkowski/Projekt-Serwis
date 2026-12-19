import { employeeOnly } from "@/lib/auth";
import { settings } from "@/lib/db";
import { json } from "@/lib/http";
export const dynamic = "force-dynamic";
function handleGET(req, ctx, staff) {
  return json(settings(staff.login));
}

export const GET = employeeOnly(handleGET);
