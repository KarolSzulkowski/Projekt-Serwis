"use client";
import { useState } from "react";
import {
  LockKeyhole,
  LockKeyholeOpen,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { Confirm, Failure, Loading } from "./Common";
import { ActionForm, Field } from "./WorkshopForms";
import { Button } from "./ui/button";
import { useStaff } from "./Identity";
import { roleLabels } from "@/lib/roles";
import { send, useResource } from "@/lib/client";

const options = Object.entries(roleLabels).map(([role, label]) => (
  <option key={role} value={role}>
    {label}
  </option>
));

function StaffRow({ user, busy, update }) {
  const { login, blocked, role } = user;
  const own = useStaff().login === login;
  const [selected, setSelected] = useState(role);
  const dirty = selected !== role;
  return (
    <li className="staff-row" aria-label={login}>
      <div>
        <strong>{login}</strong>
        <small className={blocked ? "staff-blocked" : ""}>
          {blocked ? (
            <>
              <LockKeyhole size={13} /> Zablokowane
            </>
          ) : (
            <>
              <ShieldCheck size={14} /> Aktywne
            </>
          )}
          {own && " · Twoje konto"}
        </small>
      </div>
      {own ? (
        <span className="staff-own-role">{roleLabels[role]}</span>
      ) : (
        <>
          <select
            aria-label={"Rola konta " + login}
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            disabled={busy}
          >
            {options}
          </select>
          {dirty ? (
            <Confirm
              trigger="Zapisz rolę"
              title="Zmienić uprawnienia?"
              detail={
                <>
                  Konto <strong>{login}</strong> otrzyma rolę „
                  {roleLabels[selected]}”. Wszystkie sesje tego użytkownika
                  zostaną zakończone.
                </>
              }
              action="Zmień rolę"
              disabled={busy}
              onConfirm={() => update({ login, role: selected })}
            />
          ) : (
            <Confirm
              trigger={
                blocked ? (
                  <>
                    <LockKeyholeOpen size={15} />
                    Odblokuj
                  </>
                ) : (
                  <>
                    <LockKeyhole size={15} />
                    Zablokuj
                  </>
                )
              }
              title={blocked ? "Odblokować konto?" : "Zablokować konto?"}
              detail={
                blocked ? (
                  <>
                    Użytkownik <strong>{login}</strong> będzie mógł ponownie się
                    zalogować.
                  </>
                ) : (
                  <>
                    Użytkownik <strong>{login}</strong> zostanie wylogowany na
                    wszystkich urządzeniach. Historia pracy pozostanie w
                    systemie.
                  </>
                )
              }
              action={blocked ? "Odblokuj konto" : "Zablokuj konto"}
              disabled={busy}
              onConfirm={() => update({ login, blocked: !blocked })}
            />
          )}
        </>
      )}
    </li>
  );
}

export default function Team() {
  const team = useResource("/api/workshop/team");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  function refresh(text) {
    setMessage(text);
    setError("");
    team.reload();
  }
  async function update(data) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const account = await send("/api/workshop/team", "PATCH", data);
      refresh(
        data.role
          ? `Zmieniono rolę konta ${account.login} na „${roleLabels[account.role]}”.`
          : `${account.blocked ? "Zablokowano" : "Odblokowano"} konto ${account.login}.`,
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="staff-toolbar">
        <p>Wybierz rolę pracownika lub zablokuj dostęp bez usuwania konta.</p>
        <Button
          className={adding ? "secondary" : "action"}
          aria-expanded={adding}
          disabled={busy}
          onClick={() => {
            setAdding(!adding);
            setMessage("");
            setError("");
          }}
        >
          {adding ? (
            "Anuluj"
          ) : (
            <>
              <UserPlus size={16} />
              Dodaj konto
            </>
          )}
        </Button>
      </div>
      {adding && (
        <div className="staff-create">
          <ActionForm
            action="team"
            submit="Utwórz konto"
            after={({ login }) => {
              setAdding(false);
              refresh(`Utworzono konto ${login}.`);
            }}
          >
            <Field
              name="login"
              label="Login"
              minLength={3}
              maxLength={40}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
            <Field name="role" label="Rola" defaultValue="mechanic">
              {options}
            </Field>
            <Field
              name="password"
              label="Hasło początkowe (min. 10 znaków)"
              type="password"
              minLength={10}
              maxLength={128}
              autoComplete="new-password"
            />
          </ActionForm>
        </div>
      )}
      {message && (
        <p className="message" role="status">
          {message}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {team.error ? (
        <Failure message={team.error} retry={team.reload} />
      ) : !team.data ? (
        <Loading />
      ) : (
        <ul className="staff-list">
          {team.data.map((user) => (
            <StaffRow
              key={user.login}
              user={user}
              busy={busy}
              update={update}
            />
          ))}
        </ul>
      )}
    </>
  );
}
