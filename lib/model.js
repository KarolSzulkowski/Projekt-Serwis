export const statuses = ["Przyjęte", "W naprawie", "Do odbioru", "Wydane"];
export const defaultSettings = {
  account: { name: "Pracownik" },
  notifications: { pickup: true },
};

export function dayKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function validDay(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(value + "T12:00:00Z");
  return (
    !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
  );
}

function checkText(errors, data, key, min, max) {
  if (
    typeof data[key] !== "string" ||
    data[key].trim().length < min ||
    data[key].length > max
  ) {
    errors[key] = min
      ? "Wpisz od " + min + " do " + max + " znaków."
      : "Maksymalnie " + max + " znaków.";
  }
}

export function orderErrors(data) {
  const errors = {};
  for (const [key, min, max] of [
    ["vehicle", 2, 80],
    ["plate", 2, 16],
    ["customer", 2, 100],
    ["service", 3, 300],
    ["notes", 0, 2000],
  ]) {
    checkText(errors, data, key, min, max);
  }
  if (
    data.mileage != null &&
    (!Number.isSafeInteger(data.mileage) ||
      data.mileage < 0 ||
      data.mileage > 9999999)
  )
    errors.mileage = "Podaj przebieg od 0 do 9 999 999 km.";
  for (const key of ["supplied", "belongings"])
    if (data[key] !== undefined) checkText(errors, data, key, 0, 500);
  if (!statuses.includes(data.status))
    errors.status = "Wybierz status z listy.";
  if (!validDay(data.due)) errors.due = "Podaj poprawną datę odbioru.";
  if (
    !Number.isSafeInteger(data.cents) ||
    data.cents < 0 ||
    data.cents > 99999999
  )
    errors.cents = "Podaj kwotę od 0 do 999 999,99 zł.";
  return errors;
}

export function settingsErrors(section, data) {
  const errors = {};
  if (section === "account") {
    checkText(errors, data, "name", 2, 80);
  }
  if (section === "notifications" && typeof data.pickup !== "boolean")
    errors.pickup = "Wybierz ustawienie powiadomień.";
  return errors;
}
export const money = (cents) =>
  (cents / 100).toLocaleString("pl-PL", { style: "currency", currency: "PLN" });
export const ticket = (id) => "PL-" + String(id).padStart(4, "0");
