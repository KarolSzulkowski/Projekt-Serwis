"use client";
import { useLogin } from "./Identity";
import Link from "next/link";
import "./orders.css";
import {
  ChevronRight,
  Plus,
  ClipboardList,
  TriangleAlert,
  Clock3,
  Wrench,
  Check,
  CheckCheck,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";
import { statuses, ticket, money } from "@/lib/model";
import { useToday } from "@/lib/client";
export function PageTitle({ title, children }) {
  return (
    <div className="page-title">
      <h1>{title}</h1>
      {children}
    </div>
  );
}
export function AddLink({ first = false }) {
  if (useLogin() !== "pracownik") return null;
  return (
    <Link className="action" href="/zlecenia/nowe">
      <Plus size={18} />
      {first ? "Dodaj pierwsze zlecenie" : "Nowe zlecenie"}
    </Link>
  );
}
export function Loading() {
  return (
    <div className="skeletons" role="status">
      <span className="visually-hidden">Wczytywanie danych…</span>
      {[1, 2, 3, 4].map((n) => (
        <Skeleton key={n} />
      ))}
    </div>
  );
}
export function Failure({ message, retry }) {
  return (
    <div className="notice" role="alert">
      <TriangleAlert size={20} />
      <span>{message}</span>
      <Button onClick={retry}>Spróbuj ponownie</Button>
    </div>
  );
}
export function Empty({ filtered, clear }) {
  return (
    <div className="empty">
      <ClipboardList size={32} />
      <h2>
        {filtered ? "Brak pasujących zleceń" : "Rejestr zleceń jest pusty"}
      </h2>
      {filtered ? (
        <Button onClick={clear}>Wyczyść filtry</Button>
      ) : (
        <AddLink first />
      )}
    </div>
  );
}
const icons = [Clock3, Wrench, Check, CheckCheck];
export function Status({ value }) {
  const Icon = icons[statuses.indexOf(value)] || Clock3;
  return (
    <span className={"job-status job-status-" + statuses.indexOf(value)}>
      <Icon size={14} />
      {value}
    </span>
  );
}
function shortDate(day) {
  return day.split("-").reverse().join(".");
}
export function OrdersTable({ items, showDates = false }) {
  const today = useToday();
  return (
    <table className={"jobs-table" + (showDates ? " jobs-table-register" : "")}>
      <thead>
        <tr>
          <th scope="col" className="jobs-id-head">
            Zlecenie
          </th>
          <th scope="col">Pojazd i usługa</th>
          <th scope="col" className="jobs-dates-head">
            {showDates ? "Terminy" : "Termin odbioru"}
          </th>
          <th scope="col" className="jobs-state-head">
            Status
          </th>
          <th scope="col" className="jobs-cost-head">
            Wycena
          </th>
          <th scope="col" className="jobs-open-head">
            <span className="visually-hidden">Szczegóły</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((o) => (
          <tr key={o.id}>
            <td className="idcell">
              <Link href={"/zlecenia/" + o.id}>{ticket(o.id)}</Link>
            </td>
            <td className="jobs-vehicle">
              <strong>{o.vehicle}</strong>
              {!!o.waiting && o.status !== "Wydane" && (
                <small>Oczekiwanie na część</small>
              )}
              <small>{o.service}</small>
            </td>
            <td className="jobs-dates">
              {showDates && (
                <small>
                  Przyjęcie{" "}
                  <time dateTime={o.created}>{shortDate(o.created)}</time>
                </small>
              )}
              <PickupDate
                order={o}
                today={today}
                prefix={
                  showDates ? (
                    "Odbiór "
                  ) : (
                    <span className="jobs-mobile-label">Odbiór </span>
                  )
                }
              />
            </td>
            <td className="jobs-state">
              <Status value={o.status} />
            </td>
            <td className="jobs-cost">{money(o.cents)}</td>
            <td className="jobs-open">
              <Link
                aria-label={"Otwórz " + ticket(o.id)}
                href={"/zlecenia/" + o.id}
              >
                <ChevronRight size={17} />
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export function PickupDate({ order, today, prefix = "" }) {
  const late = order.status !== "Wydane" && order.due < today;
  return (
    <span className={late ? "overdue" : undefined}>
      {prefix}
      <time dateTime={order.due}>{shortDate(order.due)}</time>
      {late && " · Po terminie"}
    </span>
  );
}
export function FormField({ id, label, error, children, ...props }) {
  const attr = {
    id,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? id + "-error" : undefined,
    ...props,
  };
  return (
    <Field className="pit-field">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children ? children(attr) : <Input {...attr} />}
      {error && <FieldError id={id + "-error"}>{error}</FieldError>}
    </Field>
  );
}
export function Confirm({
  trigger,
  title,
  detail,
  action,
  onConfirm,
  disabled,
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button disabled={disabled} className="secondary">
          {trigger}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{detail}</AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel className="secondary">Anuluj</AlertDialogCancel>
          <AlertDialogAction className="action" onClick={onConfirm}>
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
