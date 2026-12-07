import { employeeOnly } from "@/lib/auth";
import { overview } from "@/lib/db";
import { json } from "@/lib/http";
export const dynamic = "force-dynamic";
function handleGET() {
  return json(overview());
}

export const GET = employeeOnly(handleGET);
