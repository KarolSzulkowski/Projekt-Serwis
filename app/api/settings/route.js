import { employeeOnly } from "@/lib/auth";
import { settings } from "@/lib/db";
import { json } from "@/lib/http";
export const dynamic = "force-dynamic";
function handleGET() {
  return json(settings());
}

export const GET = employeeOnly(handleGET);
