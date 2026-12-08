"use client";
import { useState } from "react";
import { Search, ChevronLeft, ChevronRight, AlarmClock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useResource } from "@/lib/client";
import { statuses } from "@/lib/model";
import {
  PageTitle,
  AddLink,
  OrdersTable,
  Empty,
  Loading,
  Failure,
} from "./Common";
export default function Register({
  initialStatus,
  initialQ,
  initialOverdue,
  removed,
}) {
  const [q, setQ] = useState(initialQ),
    [overdue, setOverdue] = useState(initialOverdue),
    [status, setStatus] = useState(initialStatus),
    [sort, setSort] = useState("created-desc"),
    [page, setPage] = useState(1);
  const { data, error, reload } = useResource(
    "/api/orders?" +
      new URLSearchParams({
        q,
        status,
        sort,
        page,
        size: 8,
        overdue: overdue ? "1" : "0",
      }),
  );
  const clear = () => {
    setQ("");
    setStatus("");
    setOverdue(false);
    setPage(1);
  };
  return (
    <>
      <PageTitle title="Rejestr zleceń">
        <AddLink />
      </PageTitle>
      {removed && (
        <p role="status" className="message">
          Usunięto zlecenie.
        </p>
      )}
      <section className="jobs-register" aria-label="Lista zleceń">
        <div className="jobs-tools">
          <label className="jobs-search">
            <span>Szukaj</span>
            <div className="jobs-search-input">
              <Search size={17} aria-hidden="true" />
              <Input
                aria-label="Szukaj zlecenia"
                placeholder="Szukaj pojazdu, rejestracji lub usługi"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </label>
          <label>
            <span>Status</span>
            <select
              aria-label="Filtr statusu"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Wszystkie statusy</option>
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Sortowanie</span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="created-desc">Najnowsze przyjęcia</option>
              <option value="created-asc">Najstarsze przyjęcia</option>
              <option value="price-asc">Najniższa wycena</option>
              <option value="price-desc">Najwyższa wycena</option>
              <option value="due-asc">Najwcześniejszy odbiór</option>
              <option value="due-desc">Najpóźniejszy odbiór</option>
            </select>
          </label>
        </div>
        <div className="jobs-filter-row">
          <button
            type="button"
            className="jobs-late-toggle"
            aria-pressed={overdue}
            onClick={() => {
              setOverdue(!overdue);
              setPage(1);
            }}
          >
            <AlarmClock size={15} /> Po terminie
          </button>
          {(q || status || overdue) && (
            <button className="jobs-reset" onClick={clear}>
              Usuń filtry
            </button>
          )}
        </div>
        {error ? (
          <Failure message={error} retry={reload} />
        ) : !data ? (
          <Loading />
        ) : data.items.length ? (
          <>
            <OrdersTable items={data.items} showDates />
            <div className="jobs-pages">
              <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft size={16} /> Poprzednia
              </Button>
              <span>
                {page} / {Math.ceil(data.total / data.size)} · {data.total}{" "}
                zleceń
              </span>
              <Button
                disabled={page * data.size >= data.total}
                onClick={() => setPage(page + 1)}
              >
                Następna <ChevronRight size={16} />
              </Button>
            </div>
          </>
        ) : (
          <Empty filtered={q || status || overdue} clear={clear} />
        )}
      </section>
    </>
  );
}
