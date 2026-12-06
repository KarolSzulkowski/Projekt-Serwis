"use client";
import { useState } from "react";
import { UserRound, ReceiptText, Bell, TriangleAlert } from "lucide-react";
import { FormField, PageTitle, Failure, Loading, Confirm } from "./Common";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useResource, send, api } from "@/lib/client";
import { defaultSettings, settingsErrors } from "@/lib/model";
const sections = [
  ["account", "Konto", UserRound],
  ["billing", "Rozliczenia", ReceiptText],
  ["notifications", "Powiadomienia", Bell],
  ["danger", "Strefa niebezpieczna", TriangleAlert],
];
const labels = {
  name: "Nazwa użytkownika",
  workshop: "Nazwa warsztatu",
  company: "Nazwa firmy",
  address: "Adres do faktur",
  email: "E-mail do faktur",
};
function SettingsForm({ initial }) {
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
  async function resetBilling() {
    setBusy(true);
    setMessage("");
    try {
      await api("/api/settings/billing", { method: "DELETE" });
      setSaved({ ...saved, billing: defaultSettings.billing });
      setDraft({ ...draft, billing: defaultSettings.billing });
      setMessage("Usunięto dane do faktur.");
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="settings-layout">
      <nav aria-label="Sekcje ustawień">
        {sections.map(([key, title, Icon]) => (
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
        {key === "danger" ? (
          <>
            <p>
              Usunięcie danych do faktur wyczyści nazwę firmy, adres i e-mail
              zapisane w rozliczeniach warsztatu.
            </p>
            <Confirm
              trigger="Usuń dane do faktur"
              title="Usunąć dane rozliczeniowe?"
              detail="Trwale usuniesz dane firmy używane do wystawiania faktur."
              action="Potwierdź usunięcie"
              onConfirm={resetBilling}
              disabled={busy || !Object.values(saved.billing).some(Boolean)}
            />
          </>
        ) : (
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
                Object.keys(value).map((field) => (
                  <FormField
                    key={field}
                    id={field}
                    label={labels[field]}
                    error={errors[field]}
                    value={value[field]}
                    type={field === "email" ? "email" : "text"}
                    onChange={(e) => change(field, e.target.value)}
                  />
                ))
              )}
            </fieldset>
            <Button disabled={busy || !dirty} type="submit" className="action">
              {busy ? "Zapisywanie…" : "Zapisz zmiany"}
            </Button>
          </form>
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
