export const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const missing = () => json({ error: "Nie znaleziono zasobu." }, 404);
export async function readBody(request) {
  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  )
    return null;
  try {
    const data = await request.json();
    return data && typeof data === "object" && !Array.isArray(data)
      ? data
      : null;
  } catch {
    return null;
  }
}
export const invalidBody = () => json({ error: "Wymagany obiekt JSON." }, 400);
export const invalidFields = (fields) =>
  json({ error: "Popraw zaznaczone pola.", fields }, 400);
export async function orderId(context) {
  const { id } = await context.params;
  return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id))
    ? Number(id)
    : 0;
}
