"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Pencil } from "lucide-react";
import { useResource, send, api } from "@/lib/client";
import { orderErrors, dayKey, money, statuses, ticket } from "@/lib/model";
import {
  PageTitle,
  FormField,
  Status,
  Loading,
  Failure,
  Confirm,
} from "./Common";
import { Button } from "@/components/ui/button";
const textFields = [
  ["vehicle", "Marka i model"],
  ["plate", "Numer rejestracyjny"],
  ["customer", "Klient"],
  ["due", "Termin odbioru"],
];
function Back({ href = "/zlecenia", children = "Rejestr zleceń" }) {
  return (
    <Link className="back" href={href}>
      <ArrowLeft size={16} />
      {children}
    </Link>
  );
}
export function OrderForm({ order }) {
  const router = useRouter();
  const [values, setValues] = useState(
    order || {
      vehicle: "",
      plate: "",
      customer: "",
      service: "",
      notes: "",
      status: statuses[0],
      due: dayKey(),
    },
  );
  const [cost, setCost] = useState(
    order ? (order.cents / 100).toFixed(2) : "0,00",
  );
  const [errors, setErrors] = useState({}),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  function input(key) {
    return {
      value: values[key],
      onChange: (e) => setValues({ ...values, [key]: e.target.value }),
    };
  }
  async function submit(e) {
    e.preventDefault();
    const cents = /^\d{1,6}([.,]\d{1,2})?$/.test(cost.trim())
      ? Math.round(Number(cost.trim().replace(",", ".")) * 100)
      : NaN;
    const data = { ...values, cents };
    const invalid = orderErrors(data);
    setErrors(invalid);
    setMessage("");
    if (Object.keys(invalid).length) {
      document.getElementById(Object.keys(invalid)[0])?.focus();
      return;
    }
    setBusy(true);
    try {
      const result = await send(
        order ? "/api/orders/" + order.id : "/api/orders",
        order ? "PUT" : "POST",
        data,
      );
      router.push("/zlecenia/" + result.id + "?zapisano=1");
    } catch (error) {
      setMessage(error.message);
      setErrors(error.fields || {});
      setBusy(false);
    }
  }
  return (
    <>
      <Back />
      <PageTitle
        title={order ? "Edycja " + ticket(order.id) : "Nowe zlecenie"}
      />
      <form noValidate onSubmit={submit} className="order-form">
        <fieldset disabled={busy}>
          <legend>Dane zlecenia</legend>
          <div className="row g-4">
            {textFields.map(([key, label]) => (
              <div className="col-md-6" key={key}>
                <FormField
                  id={key}
                  label={label}
                  error={errors[key]}
                  type={key === "due" ? "date" : "text"}
                  {...input(key)}
                />
              </div>
            ))}
            <div className="col-12">
              <FormField
                id="service"
                label="Usługa lub zgłoszona usterka"
                error={errors.service}
                {...input("service")}
              >
                {(attr) => <textarea rows={2} {...attr} />}
              </FormField>
            </div>
            <div className="col-md-6">
              <FormField
                id="status"
                label="Status naprawy"
                error={errors.status}
                {...input("status")}
              >
                {(attr) => (
                  <select {...attr}>
                    {statuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                )}
              </FormField>
            </div>
            <div className="col-md-6">
              <FormField
                id="cents"
                label="Wycena brutto (zł)"
                inputMode="decimal"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                error={errors.cents}
              />
            </div>
            <div className="col-12">
              <FormField
                id="notes"
                label="Notatki mechanika (opcjonalne)"
                {...input("notes")}
                error={errors.notes}
              >
                {(attr) => <textarea rows={3} {...attr} />}
              </FormField>
            </div>
          </div>
        </fieldset>
        {message && <p role="alert">{message}</p>}
        <div className="actions">
          <Button disabled={busy} className="action" type="submit">
            {busy ? "Zapisywanie…" : "Zapisz zlecenie"}
          </Button>
          <Link href={order ? "/zlecenia/" + order.id : "/zlecenia"}>
            Anuluj
          </Link>
        </div>
      </form>
    </>
  );
}
export function OrderView({ id, edit, saved }) {
  const { data: order, error, reload } = useResource("/api/orders/" + id);
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  if (error)
    return (
      <>
        <Back />
        <Failure message={error} retry={reload} />
      </>
    );
  if (!order) return <Loading />;
  if (edit) return <OrderForm order={order} />;
  async function remove() {
    setBusy(true);
    try {
      await api("/api/orders/" + id, { method: "DELETE" });
      router.push("/zlecenia?usunieto=1");
    } catch (e) {
      setMessage(e.message);
      setBusy(false);
    }
  }
  return (
    <>
      <Back />
      <PageTitle title={ticket(order.id)}>
        <Link className="action" href={"/zlecenia/" + id + "/edycja"}>
          <Pencil size={16} />
          Edytuj zlecenie
        </Link>
      </PageTitle>
      {saved && (
        <p role="status" className="message">
          Zapisano zlecenie.
        </p>
      )}
      <section className="record">
        <Status value={order.status} />
        <h2>{order.vehicle}</h2>
        <p className="plate">{order.plate}</p>
        <dl>
          {[
            ["Klient", order.customer],
            ["Data przyjęcia", order.created],
            ["Termin odbioru", order.due],
            ["Wycena brutto", money(order.cents)],
            ["Usługa lub zgłoszona usterka", order.service],
            ["Notatki mechanika", order.notes || "Brak notatek"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      {message && <p role="alert">{message}</p>}
      <Confirm
        trigger="Usuń zlecenie"
        title={"Usunąć " + ticket(order.id) + "?"}
        detail={
          "Zlecenie dla " +
          order.vehicle +
          " zostanie trwale usunięte z rejestru."
        }
        action="Potwierdź usunięcie"
        onConfirm={remove}
        disabled={busy}
      />
    </>
  );
}
