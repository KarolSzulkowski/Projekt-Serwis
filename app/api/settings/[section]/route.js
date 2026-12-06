import { db, saveSettings } from "@/lib/db";
import { defaultSettings, settingsErrors } from "@/lib/model";
import {
  json,
  missing,
  readBody,
  invalidBody,
  invalidFields,
} from "@/lib/http";
export async function PUT(req, ctx) {
  const { section } = await ctx.params;
  if (!Object.hasOwn(defaultSettings, section)) return missing();
  const data = await readBody(req);
  if (!data) return invalidBody();
  const errors = settingsErrors(section, data);
  return Object.keys(errors).length
    ? invalidFields(errors)
    : json(saveSettings(section, data));
}
export async function DELETE(_, ctx) {
  const { section } = await ctx.params;
  if (section !== "billing") return missing();
  db().prepare("DELETE FROM settings WHERE section=?").run(section);
  return new Response(null, { status: 204 });
}
