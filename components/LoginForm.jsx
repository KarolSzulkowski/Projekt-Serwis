"use client";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import "./account.css";
import { send } from "@/lib/client";
import { FormField } from "./Common";
import { Button } from "@/components/ui/button";

export default function LoginForm({ setup }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const password = fields.get("password");
    if (setup && fields.get("confirm") !== password) {
      setError("Wpisz jednakowe hasła w obu polach.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await send("/api/session", "POST", {
        login: fields.get("login"),
        password,
        setup,
      });
      window.location.replace("/");
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <main className="staff-entry">
      <div className="staff-entry-main">
        <div className="brand">
          <span className="brandmark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>{" "}
          Pitlane
        </div>
        <div className="staff-entry-form">
          <h1>
            {setup ? "Aktywuj konto administratora" : "Logowanie pracownika"}
          </h1>
          <p className="staff-entry-intro">
            {setup ? (
              <>
                Ustaw hasło dla konta <strong>admin</strong>. Po zalogowaniu
                możesz utworzyć konta pracowników w ustawieniach.
              </>
            ) : (
              "Zaloguj się do dyspozytorni serwisu."
            )}
          </p>
          <form onSubmit={submit}>
            <fieldset disabled={busy}>
              <FormField
                id="login"
                label="Login"
                name="login"
                defaultValue="admin"
                readOnly={setup}
                required
                autoComplete="username"
              />
              <div className="staff-password">
                <FormField
                  id="password"
                  name="password"
                  label={setup ? "Nowe hasło (min. 10 znaków)" : "Hasło"}
                  type={visible ? "text" : "password"}
                  minLength={setup ? 10 : 1}
                  maxLength={128}
                  required
                  autoComplete={setup ? "new-password" : "current-password"}
                />
                <button
                  type="button"
                  className="staff-password-toggle"
                  aria-label={visible ? "Ukryj hasło" : "Pokaż hasło"}
                  aria-controls="password"
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {setup && (
                <FormField
                  id="confirm"
                  name="confirm"
                  label="Powtórz hasło"
                  type="password"
                  required
                  maxLength={128}
                  autoComplete="new-password"
                />
              )}
              {error && (
                <p className="staff-feedback staff-error" role="alert">
                  {error}
                </p>
              )}
              <Button type="submit" className="action" disabled={busy}>
                {busy ? "Logowanie…" : setup ? "Aktywuj konto" : "Zaloguj się"}
                <ArrowRight size={16} />
              </Button>
            </fieldset>
          </form>
        </div>
      </div>
      <div className="staff-entry-photo" aria-hidden="true" />
    </main>
  );
}
