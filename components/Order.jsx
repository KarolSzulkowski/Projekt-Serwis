"use client";
import ServiceSheet from "./ServiceSheet";
import { useLogin } from "./Identity";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Pencil,
  CarFront,
  Wrench,
  NotebookPen,
  UserRound,
  CalendarDays,
  Receipt,
} from "lucide-react";
import { useResource, useToday, send, api } from "@/lib/client";
import { orderErrors, dayKey, money, statuses, ticket } from "@/lib/model";
import {
  initialVehicle,
  makes,
  manualVehicle,
  modelsByMake,
} from "@/lib/vehicles";
import {
  PageTitle,
  FormField,
  Status,
  PickupDate,
  Loading,
  Failure,
  Confirm,
} from "./Common";
import { Button } from "@/components/ui/button";
const textFields = [
  ["plate", "Numer rejestracyjny"],
  ["customer", "Klient"],
];
function Back({ href = "/zlecenia", children = "Rejestr zleceń" }) {
  return (
    <Link className="back" href={href}>
      <ArrowLeft size={16} />
      {children}
    </Link>
  );
}
export function OrderForm({ order, vehicle }) {
  const router = useRouter();
  const contacts = useResource("/api/workshop/directory");
  const [car, setCar] = useState(() =>
    initialVehicle(order?.vehicle || vehicle?.model),
  );
  const [values, setValues] = useState(
    order || {
      plate: vehicle?.plate || "",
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
    const manual = car.make === manualVehicle;
    const vehicle = manual
      ? car.custom.trim()
      : car.model
        ? car.make + " " + car.model
        : "";
    const data = {
      ...values,
      cents,
      vehicle,
      mileage:
        values.mileage == null || values.mileage === ""
          ? null
          : Number(values.mileage),
    };
    let invalid = orderErrors(data);
    if (!manual && invalid.vehicle) {
      delete invalid.vehicle;
      const field = car.make ? "model" : "make";
      const message = car.make
        ? "Wybierz model pojazdu."
        : "Wybierz markę pojazdu.";
      invalid = { [field]: message, ...invalid };
    }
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
      <form noValidate onSubmit={submit} className="job-form">
        <fieldset disabled={busy}>
          <legend>
            <CarFront size={19} /> Pojazd i klient
          </legend>
          <div className="row g-4">
            <div className="col-md-6">
              <FormField id="make" label="Marka" error={errors.make}>
                {(attr) => (
                  <select
                    {...attr}
                    required
                    value={car.make}
                    onChange={(e) => {
                      setCar({ ...car, make: e.target.value, model: "" });
                      setErrors({
                        ...errors,
                        make: undefined,
                        model: undefined,
                        vehicle: undefined,
                      });
                    }}
                  >
                    <option value="" disabled>
                      Wybierz markę
                    </option>
                    {makes.map((make) => (
                      <option key={make}>{make}</option>
                    ))}
                    <option value={manualVehicle}>Pojazd spoza listy…</option>
                  </select>
                )}
              </FormField>
            </div>
            <div className="col-md-6">
              {car.make === manualVehicle ? (
                <FormField
                  id="vehicle"
                  label="Marka i model spoza listy"
                  required
                  maxLength={80}
                  value={car.custom}
                  error={errors.vehicle}
                  onChange={(e) => setCar({ ...car, custom: e.target.value })}
                />
              ) : (
                <FormField id="model" label="Model" error={errors.model}>
                  {(attr) => (
                    <select
                      {...attr}
                      required
                      disabled={!car.make}
                      value={car.model}
                      onChange={(e) => {
                        setCar({ ...car, model: e.target.value });
                        setErrors({ ...errors, model: undefined });
                      }}
                    >
                      <option value="" disabled>
                        {car.make ? "Wybierz model" : "Najpierw wybierz markę"}
                      </option>
                      {(modelsByMake[car.make] || []).map((model) => (
                        <option key={model}>{model}</option>
                      ))}
                    </select>
                  )}
                </FormField>
              )}
            </div>
            <div className="col-md-6">
              <FormField
                id="mileage"
                label="Przebieg (km)"
                type="number"
                min="0"
                max="9999999"
                {...input("mileage")}
                value={values.mileage ?? ""}
                error={errors.mileage}
              />
            </div>
            <datalist id="order-customers">
              {contacts.data?.customers.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
            {textFields.map(([key, label]) => (
              <div className="col-md-6" key={key}>
                <FormField
                  id={key}
                  label={label}
                  error={errors[key]}
                  type="text"
                  list={key === "customer" ? "order-customers" : undefined}
                  {...input(key)}
                />
              </div>
            ))}
          </div>
          <div className="row g-4 mt-1">
            <div className="col-md-6">
              <FormField
                id="supplied"
                label="Części dostarczone przez klienta"
                maxLength={500}
                {...input("supplied")}
                value={values.supplied ?? ""}
              />
            </div>
            <div className="col-md-6">
              <FormField
                id="belongings"
                label="Rzeczy pozostawione w pojeździe"
                maxLength={500}
                {...input("belongings")}
                value={values.belongings ?? ""}
              />
            </div>
          </div>
        </fieldset>
        <fieldset disabled={busy}>
          <legend>
            <Wrench size={19} /> Naprawa
          </legend>
          <div className="row g-4">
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
            <div className="col-lg-4 col-md-6">
              <FormField
                id="due"
                label="Termin odbioru"
                type="date"
                error={errors.due}
                {...input("due")}
              />
            </div>
            <div className="col-lg-4 col-md-6">
              <FormField
                id="status"
                label="Status naprawy"
                error={errors.status}
                {...input("status")}
              >
                {(attr) => (
                  <select {...attr}>
                    {(order ? statuses.slice(0, -1) : statuses).map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                )}
              </FormField>
            </div>
            <div className="col-lg-4 col-md-6">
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
        <div className="job-form-actions">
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
  const today = useToday();
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  const advisor = useLogin() === "pracownik";
  if (error)
    return (
      <>
        <Back />
        <Failure message={error} retry={reload} />
      </>
    );
  if (!order) return <Loading />;
  const editable = advisor && order.status !== "Wydane";
  if (edit && editable) return <OrderForm order={order} />;
  const nextStatus = statuses[statuses.indexOf(order.status) + 1];
  async function advance() {
    setBusy(true);
    setMessage("");
    try {
      await send("/api/orders/" + id, "PATCH", { status: nextStatus });
      reload();
    } catch (e) {
      setMessage(e.message);
      if (e.status === 409 || e.status === 404) reload();
    } finally {
      setBusy(false);
    }
  }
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
        {editable && (
          <Link className="action" href={"/zlecenia/" + id + "/edycja"}>
            <Pencil size={16} />
            Edytuj zlecenie
          </Link>
        )}
      </PageTitle>
      {saved && (
        <p role="status" className="message">
          Zapisano zlecenie.
        </p>
      )}
      <article className="job-sheet" aria-label="Karta naprawy">
        <header className="job-sheet-head">
          <div className="job-identity">
            <span className="job-car-icon" aria-hidden="true">
              <CarFront size={28} />
            </span>
            <div>
              <h2>{order.vehicle}</h2>
              <p className="job-plate">{order.plate}</p>
            </div>
          </div>
          <span aria-live="polite">
            <Status value={order.status} />
          </span>
        </header>
        <div className="job-sheet-body">
          <section className="job-description">
            <h3>
              <Wrench size={18} /> Usługa lub zgłoszona usterka
            </h3>
            <p>{order.service}</p>
            <h3>
              <NotebookPen size={18} /> Notatki mechanika
            </h3>
            <p className={order.notes ? "" : "job-note-empty"}>
              {order.notes || "Brak notatek"}
            </p>
          </section>
          <dl className="job-facts">
            <div>
              <dt>
                <UserRound size={16} /> Klient
              </dt>
              <dd>{order.customer}</dd>
            </div>
            <div>
              <dt>
                <CalendarDays size={16} /> Data przyjęcia
              </dt>
              <dd>
                <time dateTime={order.created}>
                  {order.created.split("-").reverse().join(".")}
                </time>
              </dd>
            </div>
            <div>
              <dt>
                <CalendarDays size={16} /> Termin odbioru
              </dt>
              <dd>
                <PickupDate order={order} today={today} />
              </dd>
            </div>
            <div>
              <dt>
                <Receipt size={16} /> Wycena brutto
              </dt>
              <dd className="job-total">{money(order.cents)}</dd>
            </div>
          </dl>
        </div>
        {nextStatus && nextStatus !== "Wydane" && (
          <footer className="job-sheet-actions">
            <Button
              type="button"
              className="action"
              disabled={busy}
              onClick={advance}
            >
              {busy ? "Zapisywanie…" : "Zmień na: " + nextStatus}{" "}
              <ArrowRight size={16} />
            </Button>
          </footer>
        )}
      </article>
      <ServiceSheet order={order} reload={reload} />
      {nextStatus === "Wydane" && advisor && (
        <Confirm
          trigger="Zmień na: Wydane"
          title="Zatwierdzić zestawienie i wydać pojazd?"
          detail="Sprawdź zakres zaakceptowanych prac, ich realizację i części po zwrotach. Po wydaniu karta będzie tylko do odczytu."
          action="Zatwierdź wydanie"
          onConfirm={advance}
          disabled={busy}
        />
      )}
      {message && <p role="alert">{message}</p>}
      {editable && (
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
      )}
    </>
  );
}
