"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageTitle, Failure, Loading } from "./Common";
import { ActionForm, Field, Price } from "./WorkshopForms";
import { useResource } from "@/lib/client";
import { dayKey, money, ticket } from "@/lib/model";
import { useLogin } from "./Identity";
function Resource({ resource, children }) {
  if (resource.error)
    return <Failure message={resource.error} retry={resource.reload} />;
  return resource.data ? children(resource.data) : <Loading />;
}
function OrderLink({ id }) {
  return <Link href={"/zlecenia/" + id}>{ticket(id)}</Link>;
}
function VehicleFields({ directory }) {
  const [vehicle, setVehicle] = useState(null);
  return (
    <>
      <Field
        name="existing"
        label="Pojazd z kartoteki"
        optional
        onChange={(e) =>
          setVehicle(
            directory.vehicles.find((v) => v.id === Number(e.target.value)),
          )
        }
      >
        <option value="">Wpisz pojazd ręcznie</option>
        {directory.vehicles.map((v) => (
          <option key={v.id} value={v.id}>
            {v.plate} · {v.model}
          </option>
        ))}
      </Field>
      <Field
        key={"model" + vehicle?.id}
        name="vehicle"
        label="Marka i model"
        defaultValue={vehicle?.model}
        maxLength={80}
      />
      <Field
        key={"plate" + vehicle?.id}
        name="plate"
        label="Rejestracja"
        defaultValue={vehicle?.plate}
        maxLength={16}
      />
      <Field
        name="customer"
        label="Zleceniodawca"
        list="known-customers"
        maxLength={100}
      />
      <datalist id="known-customers">
        {directory.customers.map((c) => (
          <option key={c.id} value={c.name} />
        ))}
      </datalist>
    </>
  );
}
function History({ record }) {
  const history = useResource(
    "/api/workshop/history?id=" +
      record.id +
      (record.plate ? "" : "&by=customer"),
  );
  return (
    <div className="workshop-panel">
      <h2>
        {record.plate
          ? record.model + " · " + record.plate
          : "Zlecenia · " + record.name}
      </h2>
      <Resource resource={history}>
        {(rows) => (
          <>
            {rows.length === 0 && <p>Brak zleceń w tej kartotece.</p>}
            <ul className="workshop-list">
              {rows.map((o) => (
                <li key={o.id}>
                  <div>
                    <OrderLink id={o.id} /> · {o.service}
                    <small>
                      {o.created} · {record.plate ? o.customer : o.plate} ·{" "}
                      {o.mileage == null ? "Brak przebiegu" : o.mileage + " km"}
                    </small>
                  </div>
                  <span>
                    {o.status} · {money(o.cents)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Resource>
    </div>
  );
}
export function Directory() {
  const directory = useResource("/api/workshop/directory"),
    advisor = useLogin() === "pracownik";
  const [q, setQ] = useState(""),
    [selected, setSelected] = useState(null),
    [tab, setTab] = useState("vehicles");
  return (
    <>
      <PageTitle title="Kartoteki" />
      <div className="workshop-stack">
        <Resource resource={directory}>
          {(data) => (
            <>
              {advisor && (
                <details>
                  <summary>Zarejestruj klienta i pojazd</summary>
                  <ActionForm
                    action="profile"
                    submit="Zapisz w kartotekach"
                    after={directory.reload}
                  >
                    <VehicleFields directory={data} />
                    <Field
                      name="contact"
                      label="Telefon lub e-mail"
                      optional
                      maxLength={120}
                    />
                  </ActionForm>
                </details>
              )}
              <section className="workshop-panel">
                <div className="workshop-toolbar">
                  <label>
                    Kartoteka
                    <select
                      value={tab}
                      onChange={(e) => {
                        setTab(e.target.value);
                        setSelected(null);
                      }}
                    >
                      <option value="vehicles">Pojazdy</option>
                      <option value="customers">Klienci</option>
                    </select>
                  </label>
                  <label>
                    Szukaj
                    <input
                      type="search"
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      placeholder="Model, numer lub nazwisko"
                    />
                  </label>
                </div>
                <ul className="workshop-list">
                  {data[tab]
                    .filter((row) =>
                      Object.values(row)
                        .join(" ")
                        .toLocaleLowerCase("pl")
                        .includes(q.toLocaleLowerCase("pl")),
                    )
                    .map((row) => (
                      <li key={row.id}>
                        <div>
                          <strong>{row.model || row.name}</strong>
                          <small>{row.plate || row.contact}</small>
                          {!row.plate && (
                            <small>
                              {data.associations
                                .filter((a) => a.customerId === row.id)
                                .map(
                                  (a) =>
                                    data.vehicles.find(
                                      (v) => v.id === a.vehicleId,
                                    )?.plate,
                                )
                                .join(" · ")}
                            </small>
                          )}
                        </div>
                        {row.plate ? (
                          <>
                            <button onClick={() => setSelected(row)}>
                              Historia · {row.plate}
                            </button>
                            {advisor && (
                              <Link href={"/zlecenia/nowe?pojazd=" + row.id}>
                                Przyjmij pojazd
                              </Link>
                            )}
                          </>
                        ) : (
                          <button onClick={() => setSelected(row)}>
                            Zlecenia klienta
                          </button>
                        )}
                      </li>
                    ))}
                </ul>
                {!data[tab].some((row) =>
                  Object.values(row)
                    .join(" ")
                    .toLocaleLowerCase("pl")
                    .includes(q.toLocaleLowerCase("pl")),
                ) && <p>Brak pasujących wpisów.</p>}
              </section>
              {selected && <History record={selected} />}
            </>
          )}
        </Resource>
      </div>
    </>
  );
}
function Times({ bays, day, visit }) {
  return (
    <>
      <Field name="day" label="Dzień wizyty" type="date" defaultValue={day} />
      <Field name="bayId" label="Stanowisko" defaultValue={visit?.bayId}>
        {bays.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </Field>
      <Field
        name="start"
        type="time"
        label="Od godziny"
        defaultValue={visit?.start || "08:00"}
      />
      <Field
        name="end"
        type="time"
        label="Do godziny"
        defaultValue={visit?.end || "09:00"}
      />
    </>
  );
}
export function Calendar() {
  const [day, setDay] = useState(dayKey),
    calendar = useResource("/api/workshop/calendar?day=" + day),
    catalog = useResource("/api/workshop/directory");
  const advisor = useLogin() === "pracownik",
    router = useRouter();
  return (
    <>
      <PageTitle title="Terminarz stanowisk" />
      <div className="workshop-stack">
        <div className="workshop-toolbar">
          <label>
            Plan na dzień
            <input
              type="date"
              value={day}
              onChange={(e) => {
                if (e.target.value) setDay(e.target.value);
              }}
            />
          </label>
        </div>
        <Resource resource={calendar}>
          {({ visits, bays }) => (
            <>
              {advisor && (
                <>
                  <details>
                    <summary>Zarezerwuj stanowisko</summary>
                    <Resource resource={catalog}>
                      {(directory) => (
                        <ActionForm
                          action="visit"
                          submit="Zapisz rezerwację"
                          after={(_, data) => {
                            setDay(data.day);
                            calendar.reload();
                            catalog.reload();
                          }}
                        >
                          <Times bays={bays} day={day} />
                          <VehicleFields directory={directory} />
                          <Field
                            name="reason"
                            label="Zgłoszony objaw"
                            minLength={3}
                            maxLength={300}
                          />
                        </ActionForm>
                      )}
                    </Resource>
                  </details>
                  <details>
                    <summary>Dodaj stanowisko</summary>
                    <ActionForm
                      action="bay"
                      submit="Dodaj stanowisko"
                      after={calendar.reload}
                    >
                      <Field name="name" label="Nazwa stanowiska" />
                    </ActionForm>
                  </details>
                </>
              )}
              {bays.map((b) => (
                <section className="workshop-panel" key={b.id}>
                  <h2>{b.name}</h2>
                  <ul className="workshop-list">
                    {visits
                      .filter((v) => v.bayId === b.id)
                      .map((v) => (
                        <li key={v.id}>
                          <div>
                            <strong>
                              {v.start}–{v.end} · {v.vehicle}
                            </strong>
                            <small>
                              {v.plate} · {v.customer} · {v.reason}
                            </small>
                          </div>
                          {v.cancelled ? (
                            <span>Odwołana</span>
                          ) : v.orderId ? (
                            <OrderLink id={v.orderId} />
                          ) : advisor ? (
                            <details>
                              <summary>Obsłuż wizytę</summary>
                              <div className="workshop-stack">
                                <ActionForm
                                  action="admit"
                                  values={{ id: v.id }}
                                  submit="Otwórz zlecenie"
                                  after={(r) =>
                                    router.push("/zlecenia/" + r.id)
                                  }
                                >
                                  <Field
                                    name="mileage"
                                    label="Przebieg (km)"
                                    type="number"
                                    min="0"
                                    max="9999999"
                                  />
                                  <Field
                                    name="due"
                                    label="Termin odbioru"
                                    type="date"
                                    defaultValue={day}
                                  />
                                </ActionForm>
                                <ActionForm
                                  action="visit"
                                  values={{ id: v.id }}
                                  submit="Przełóż wizytę"
                                  after={(_, data) => {
                                    setDay(data.day);
                                    calendar.reload();
                                  }}
                                >
                                  <Times visit={v} bays={bays} day={day} />
                                </ActionForm>
                                <ActionForm
                                  action="cancel"
                                  values={{ id: v.id }}
                                  submit="Odwołaj rezerwację"
                                  after={calendar.reload}
                                />
                              </div>
                            </details>
                          ) : (
                            <span>Zaplanowana</span>
                          )}
                        </li>
                      ))}
                  </ul>
                  {!visits.some((v) => v.bayId === b.id) && (
                    <p>Brak rezerwacji.</p>
                  )}
                </section>
              ))}
            </>
          )}
        </Resource>
      </div>
    </>
  );
}
export function PartSelect({ parts }) {
  return (
    <Field name="partId" label="Część">
      <option value="">Wybierz część</option>
      {parts.map((p) => (
        <option key={p.id} value={p.id}>
          {p.sku} · {p.name} · stan {p.quantity}
        </option>
      ))}
    </Field>
  );
}
export function Quantity() {
  return (
    <Field
      name="qty"
      label="Ilość (szt.)"
      type="number"
      min="1"
      max="99999"
      defaultValue="1"
    />
  );
}
export function Inventory() {
  const stock = useResource("/api/workshop/stock"),
    advisor = useLogin() === "pracownik";
  return (
    <>
      <PageTitle title="Magazyn części" />
      <div className="workshop-stack">
        <Resource resource={stock}>
          {({ parts, movements }) => (
            <>
              {advisor && (
                <details>
                  <summary>Dodaj pozycję katalogową</summary>
                  <ActionForm
                    action="part"
                    submit="Zapisz część"
                    after={stock.reload}
                  >
                    <Field name="sku" label="Numer katalogowy" />
                    <Field name="name" label="Nazwa części" />
                    <Price />
                  </ActionForm>
                </details>
              )}
              {parts.length > 0 && (
                <details>
                  <summary>Przyjmij dostawę</summary>
                  <ActionForm
                    action="movement"
                    values={{ kind: "dostawa" }}
                    submit="Przyjmij do magazynu"
                    after={stock.reload}
                  >
                    <PartSelect parts={parts} />
                    <Quantity />
                  </ActionForm>
                </details>
              )}
              {advisor && parts.length > 0 && (
                <details>
                  <summary>Importuj pozycje dostawy</summary>
                  <ActionForm
                    action="delivery"
                    after={stock.reload}
                    submit="Przyjmij całą dostawę"
                  >
                    <Field name="supplier" label="Dostawca" />
                    <Field name="reference" label="Numer dostawy" />
                    <label>
                      Pozycje CSV · numer katalogowy;ilość
                      <textarea
                        name="lines"
                        required
                        rows={4}
                        maxLength={20000}
                        placeholder={parts[0].sku + ";2"}
                      />
                    </label>
                  </ActionForm>
                </details>
              )}
              <section className="workshop-panel">
                <h2>Stany magazynowe</h2>
                {!parts.length && <p>Katalog części jest pusty.</p>}
                <ul className="workshop-list">
                  {parts.map((p) => (
                    <li key={p.id}>
                      <div>
                        <strong>{p.name}</strong>
                        <small>
                          {p.sku} · {money(p.cents)} / szt.
                        </small>
                      </div>
                      {p.quantity} szt.
                    </li>
                  ))}
                </ul>
              </section>
              <section className="workshop-panel">
                <h2>Ostatnie ruchy</h2>
                {!movements.length && <p>Brak ruchów magazynowych.</p>}
                <ul className="workshop-list">
                  {movements.map((m) => (
                    <li key={m.id}>
                      <div>
                        <strong>{m.name}</strong>
                        <small>
                          {m.day} · {m.sku} · {m.kind}{" "}
                          {m.reference &&
                            "· " + m.supplier + " / " + m.reference}
                        </small>
                      </div>
                      <span>
                        {m.qty} szt. {m.orderId && <OrderLink id={m.orderId} />}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </Resource>
      </div>
    </>
  );
}
