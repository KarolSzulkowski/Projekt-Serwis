import { advisorOnly } from "@/lib/auth";
import { saveSettings } from "@/lib/db";
import { defaultSettings, settingsErrors } from "@/lib/model";
import {
  json,
  missing,
  readBody,
  invalidBody,
  invalidFields,
} from "@/lib/http";
async function handlePUT(req, ctx, staff) {
  const { section } = await ctx.params;
  if (!Object.hasOwn(defaultSettings, section)) return missing();
  const data = await readBody(req);
  if (!data) return invalidBody();
  const errors = settingsErrors(section, data);
  return Object.keys(errors).length
    ? invalidFields(errors)
    : json(saveSettings(section, data, staff.login));
}

export const PUT = advisorOnly(handlePUT);
