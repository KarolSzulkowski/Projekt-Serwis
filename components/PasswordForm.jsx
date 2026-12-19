"use client";
import { useState } from "react";
import { Button } from "./ui/button";
import { Field } from "./WorkshopForms";
import { useStaff } from "./Identity";
import { send } from "@/lib/client";

export default function PasswordForm() {
  const { login } = useStaff();
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const { currentPassword, newPassword, confirm } = Object.fromEntries(
      new FormData(form),
    );
    setSaved(false);
    if (newPassword !== confirm) {
      setErrors({ confirm: "Wpisz jednakowe hasła w obu polach." });
      form.elements.confirm.focus();
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      await send("/api/settings/password", "PUT", {
        currentPassword,
        newPassword,
      });
      form.reset();
      setSaved(true);
    } catch (e) {
      setErrors(e.fields || { message: e.message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="password-form"
      onSubmit={submit}
      onChange={() => {
        setSaved(false);
        setErrors({});
      }}
    >
      <p>
        Po zmianie hasła pozostałe sesje konta <strong>{login}</strong> zostaną
        zakończone.
      </p>
      <input
        type="hidden"
        name="username"
        value={login}
        autoComplete="username"
      />
      <fieldset disabled={busy}>
        <Field
          name="currentPassword"
          label="Obecne hasło"
          error={errors.currentPassword}
          type="password"
          maxLength={128}
          autoComplete="current-password"
        />
        <Field
          name="newPassword"
          label="Nowe hasło (min. 10 znaków)"
          error={errors.newPassword}
          type="password"
          minLength={10}
          maxLength={128}
          autoComplete="new-password"
        />
        <Field
          name="confirm"
          label="Powtórz nowe hasło"
          error={errors.confirm}
          type="password"
          minLength={10}
          maxLength={128}
          autoComplete="new-password"
        />
      </fieldset>
      <Button className="action" disabled={busy} type="submit">
        {busy ? "Zapisywanie…" : "Zmień hasło"}
      </Button>
      {errors.message && <p role="alert">{errors.message}</p>}
      {saved && (
        <p role="status" className="message">
          Hasło zostało zmienione.
        </p>
      )}
    </form>
  );
}
