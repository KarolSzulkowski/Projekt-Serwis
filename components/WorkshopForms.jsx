"use client";
import { useState, useId } from "react";
import { send } from "@/lib/client";
import { FormField } from "./Common";
import { Button } from "./ui/button";
import "./workshop.css";
export function Field({
  label,
  name,
  type = "text",
  children,
  optional = false,
  ...props
}) {
  const generatedId = useId();
  const id = props.id || generatedId;
  return (
    <FormField
      id={id}
      label={label}
      name={name}
      type={type}
      required={!optional}
      {...props}
    >
      {children ? (attr) => <select {...attr}>{children}</select> : undefined}
    </FormField>
  );
}
export function ActionForm({
  action,
  title,
  submit,
  children,
  after,
  values = {},
  prepare,
  reset = true,
}) {
  const [invalidQty, setInvalidQty] = useState(false);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function save(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = { ...Object.fromEntries(new FormData(form)), ...values };
    for (const name of ["bayId", "partId", "qty", "orderId", "id", "mileage"])
      if (name in data) data[name] = Number(data[name]);
    if ("price" in data) {
      data.cents = Math.round(
        Number(String(data.price).replace(",", ".")) * 100,
      );
      delete data.price;
    }
    if (prepare) prepare(data, form);
    setBusy(true);
    setMessage("");
    setInvalidQty(false);
    try {
      const result = await send("/api/workshop/" + action, "POST", data);
      if (reset) form.reset();
      setMessage("Zapisano.");
      after?.(result, data);
    } catch (e) {
      setMessage(e.message);
      if (action === "movement" && /ilość/i.test(e.message)) {
        setInvalidQty(true);
        form.elements.qty?.focus();
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="workshop-form" onSubmit={save}>
      {title && <h3>{title}</h3>}
      <fieldset disabled={busy} data-invalid-qty={invalidQty}>
        {children}
      </fieldset>
      <Button type="submit" className="action" disabled={busy}>
        {busy ? "Zapisywanie…" : submit}
      </Button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
export function Price({ label = "Cena jednostkowa brutto (zł)", ...props }) {
  return (
    <Field
      name="price"
      label={label}
      type="number"
      step=".01"
      min="0"
      max="999999.99"
      {...props}
    />
  );
}
