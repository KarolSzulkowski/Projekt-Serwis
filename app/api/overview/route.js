import { employeeOnly } from "@/lib/auth";
import { overview } from "@/lib/db";
import { json } from "@/lib/http";
export const dynamic = "force-dynamic";
function handleGET(req, ctx, staff) {
  return json(overview(staff.login));
}

export const GET = employeeOnly(handleGET);
