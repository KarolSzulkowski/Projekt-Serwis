import { settings } from "@/lib/db";
import { json } from "@/lib/http";
export const dynamic = "force-dynamic";
export function GET() {
  return json(settings());
}
