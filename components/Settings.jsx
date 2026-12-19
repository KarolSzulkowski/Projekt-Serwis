"use client";
import { useStaff } from "./Identity";
import Team from "./Team";
import PasswordForm from "./PasswordForm";
import { mayManageStaff, mayAdvise, roleLabels } from "@/lib/roles";
import { useState } from "react";
import "./account.css";
import { UserRound, Bell, LogOut, UsersRound, KeyRound } from "lucide-react";
import { FormField, PageTitle, Failure, Loading } from "./Common";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useResource, send, api } from "@/lib/client";
import { settingsErrors } from "@/lib/model";
const sections = [
  ["account", "Konto", UserRound],
  ["password", "Hasło", KeyRound],
  ["notifications", "Powiadomienia", Bell, mayAdvise],
  ["team", "Konta pracowników", UsersRound, mayManageStaff],
];
function SettingsForm({ initial }) {
  const { login, role } = useStaff();
  const [selected, setSelected] = useState("account"),
    [saved, setSaved] = useState(initial),
    [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState({}),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const [key, title, Icon] = sections.find(([key]) => key === selected);
  const value = draft[key];
  const dirty = JSON.stringify(value) !== JSON.stringify(saved[key]);
  function select(key) {
    setSelected(key);
    setErrors({});
    setMessage("");
  }
  function change(field, v) {
    setDraft({ ...draft, [key]: { ...value, [field]: v } });
    setMessage("");
  }
  async function submit(e) {
    e.preventDefault();
    const errors = settingsErrors(key, value);
    setErrors(errors);
    if (Object.keys(errors).length) {
      document.getElementById(Object.keys(errors)[0])?.focus();
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const result = await send("/api/settings/" + key, "PUT", value);
      setSaved({ ...saved, [key]: result });
      setDraft({ ...draft, [key]: result });
      setMessage("Zapisano");
      window.dispatchEvent(new Event("pitlane-settings"));
    } catch (e) {
      setMessage(e.message);
      setErrors(e.fields || {});
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await api("/api/session", { method: "DELETE" });
      window.location.replace("/logowanie");
    } catch (error) {
      setBusy(false);
      setMessage(error.message);
    }
  }
  return (
    <div className="settings-layout">
      <nav aria-label="Sekcje ustawień">
        {sections
          .filter(([, , , allowed]) => !allowed || allowed(role))
          .map(([key, title, Icon]) => (
            <button
              type="button"
              disabled={busy}
              key={key}
              aria-current={key === selected ? "page" : undefined}
              onClick={() => select(key)}
            >
              <Icon size={17} />
              {title}
            </button>
          ))}
      </nav>
      <section className="settings-panel">
        <div className="section-lead">
          <Icon size={20} />
          <h2>{title}</h2>
        </div>
        {key === "team" ? (
          <Team />
        ) : key === "password" ? (
          <PasswordForm />
        ) : (
          mayAdvise(role) && (
            <form noValidate onSubmit={submit}>
              <fieldset disabled={busy}>
                {key === "notifications" ? (
                  <label className="switchline" htmlFor="pickup">
                    Pokaż na pulpicie powiadomienie o zleceniach do odbioru
                    <Switch
                      id="pickup"
                      checked={value.pickup}
                      onCheckedChange={(v) => change("pickup", v)}
                    />
                  </label>
                ) : (
                  <FormField
                    id="name"
                    label="Nazwa użytkownika"
                    error={errors.name}
                    value={value.name}
                    maxLength={80}
                    onChange={(e) => change("name", e.target.value)}
                  />
                )}
              </fieldset>
              <Button
                disabled={busy || !dirty}
                type="submit"
                className="action"
              >
                {busy ? "Zapisywanie…" : "Zapisz zmiany"}
              </Button>
            </form>
          )
        )}
        {key === "account" && (
          <div className="account-session">
            <p>
              {roleLabels[role]} <strong>{login}</strong>
            </p>
            <Button disabled={busy} onClick={logout}>
              <LogOut size={16} /> Wyloguj się
            </Button>
          </div>
        )}
        {message && (
          <p role="status" className="message">
            {message}
          </p>
        )}
      </section>
    </div>
  );
}
export default function Settings() {
  const { data, error, reload } = useResource("/api/settings");
  return (
    <>
      <PageTitle title="Ustawienia warsztatu" />
      {error ? (
        <Failure message={error} retry={reload} />
      ) : data ? (
        <SettingsForm initial={data} />
      ) : (
        <Loading />
      )}
    </>
  );
}
