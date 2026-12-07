"use client";
import { useState } from "react";
import { ArrowRight, KeyRound } from "lucide-react";
import { send } from "@/lib/client";
import { FormField } from "./Common";
import { Button } from "@/components/ui/button";

export default function LoginForm({ setup }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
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
    <main className="login-screen">
      <div className="login-box">
        <div className="brand">
          <span className="brandmark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>{" "}
          PITLANE
        </div>
        <div className="login-heading">
          <KeyRound size={20} />
          <h1>{setup ? "Aktywuj konto pracownika" : "Logowanie pracownika"}</h1>
        </div>
        {setup && (
          <p>
            Ustaw własne hasło dla loginu <strong>pracownik</strong>. Użyjesz go
            przy kolejnych logowaniach.
          </p>
        )}
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            <FormField
              id="login"
              label="Login"
              name="login"
              defaultValue="pracownik"
              readOnly={setup}
              required
              autoComplete="username"
            />
            <FormField
              id="password"
              name="password"
              label={setup ? "Nowe hasło (min. 10 znaków)" : "Hasło"}
              type="password"
              minLength={setup ? 10 : 1}
              maxLength={128}
              required
              autoComplete={setup ? "new-password" : "current-password"}
            />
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
              <p className="message" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" className="action" disabled={busy}>
              {busy ? "Chwileczkę…" : setup ? "Aktywuj konto" : "Zaloguj się"}
              <ArrowRight size={16} />
            </Button>
          </fieldset>
        </form>
      </div>
    </main>
  );
}
