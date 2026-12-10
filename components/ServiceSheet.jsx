"use client";
import { useResource } from "@/lib/client";
import { useLogin } from "./Identity";
import { ActionForm, Field, Price } from "./WorkshopForms";
import { PartSelect, Quantity } from "./Workshop";
import { dayKey, money } from "@/lib/model";
import { Failure, Loading } from "./Common";
export default function ServiceSheet({ order, reload }) {
  const sheet = useResource("/api/workshop/sheet?id=" + order.id),
    stock = useResource("/api/workshop/stock");
  const advisor = useLogin() === "pracownik",
    open = order.status !== "Wydane",
    values = { orderId: order.id };
  if (sheet.error)
    return <Failure message={sheet.error} retry={sheet.reload} />;
  if (!sheet.data) return <Loading />;
  const { decisions, parts } = sheet.data;
  return (
    <section className="workshop-stack order-extension">
      <h2>Dokumentacja naprawy</h2>
      <div>
        <h3>Przyjęcie pojazdu</h3>
        <p>
          Przebieg:{" "}
          {order.mileage == null ? "brak danych" : order.mileage + " km"}
        </p>
        <p>Części klienta: {order.supplied || "brak wpisu"}</p>
        <p>Rzeczy pozostawione: {order.belongings || "brak wpisu"}</p>
      </div>
      <div>
        <h3>Ustalenia z klientem</h3>
        {!decisions.length && <p>Brak zapisanych decyzji.</p>}
        <ul className="workshop-list">
          {decisions.map((d) => (
            <li key={d.id}>
              <div>
                <strong>
                  {d.outcome} · {money(d.cents)}
                </strong>
                <small>{d.day}</small>
                <p className="workshop-note">{d.scope}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      {open && advisor && (
        <details>
          <summary>Dodaj wycenę i decyzję</summary>
          <ActionForm
            action="decision"
            values={values}
            after={sheet.reload}
            submit="Zapisz decyzję"
          >
            <Field
              name="scope"
              label="Proponowany zakres prac"
              maxLength={2000}
            />
            <Price
              label="Wycena zakresu (zł)"
              defaultValue={order.cents / 100}
            />
            <Field name="outcome" label="Decyzja">
              {["Akceptacja", "Odmowa", "Do decyzji"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Field>
            <Field
              name="day"
              label="Data ustalenia"
              type="date"
              defaultValue={dayKey()}
            />
          </ActionForm>
        </details>
      )}
      <div>
        <h3>Realizacja</h3>
        <p className="workshop-note">
          Diagnoza: {order.diagnosis || "brak wpisu"}
        </p>
        <p className="workshop-note">
          Wykonane prace: {order.workDone || "brak wpisu"}
        </p>
        {open && !!order.waiting && <strong>Oczekiwanie na część</strong>}
      </div>
      {open && (
        <details>
          <summary>Uzupełnij przebieg naprawy</summary>
          <ActionForm
            action="progress"
            submit="Zapisz realizację"
            values={values}
            after={reload}
            prepare={(d, f) => {
              d.waiting = f.elements.waiting.checked;
            }}
          >
            <Field
              name="diagnosis"
              label="Rozpoznanie mechanika"
              optional
              maxLength={2000}
              defaultValue={order.diagnosis}
            />
            <Field
              name="workDone"
              label="Wykonane czynności"
              optional
              maxLength={2000}
              defaultValue={order.workDone}
            />
            <label className="workshop-check">
              <input
                name="waiting"
                type="checkbox"
                defaultChecked={!!order.waiting}
              />
              Oczekiwanie na część
            </label>
          </ActionForm>
        </details>
      )}
      <div>
        <h3>Części po zwrotach</h3>
        {!parts.length && <p>Brak wydań z magazynu.</p>}
        <ul className="workshop-list">
          {parts.map((p) => (
            <li key={p.id}>
              <div>
                {p.name}
                <small>
                  {p.sku} · {p.qty} szt. × {money(p.cents)}
                </small>
              </div>
              {money(p.qty * p.cents)}
            </li>
          ))}
        </ul>
        <strong>
          Wartość materiałów:{" "}
          {money(parts.reduce((sum, p) => sum + p.qty * p.cents, 0))}
        </strong>
      </div>
      {open && (
        <details>
          <summary>Wydaj lub zwróć część</summary>
          {stock.error ? (
            <Failure message={stock.error} retry={stock.reload} />
          ) : stock.data?.parts.length ? (
            <ActionForm
              action="movement"
              values={values}
              after={() => {
                stock.reload();
                sheet.reload();
              }}
              submit="Zaksięguj ruch"
            >
              <PartSelect parts={stock.data.parts} />
              <Field name="kind" label="Operacja">
                <option value="wydanie">Wydanie do zlecenia</option>
                <option value="zwrot">Zwrot z wydania</option>
              </Field>
              <Quantity />
            </ActionForm>
          ) : (
            <p>
              {stock.data
                ? "Najpierw dodaj część w magazynie."
                : "Wczytywanie katalogu…"}
            </p>
          )}
        </details>
      )}
      <button
        type="button"
        className="print-hide"
        onClick={() => window.print()}
      >
        Drukuj kartę naprawy
      </button>
    </section>
  );
}
