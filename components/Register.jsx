"use client";
import { useState } from "react";
import { Search } from "lucide-react";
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
export default function Register({ initialStatus, removed }) {
  const [q, setQ] = useState(""),
    [status, setStatus] = useState(initialStatus),
    [sort, setSort] = useState("created-desc"),
    [page, setPage] = useState(1);
  const { data, error, reload } = useResource(
    "/api/orders?" + new URLSearchParams({ q, status, sort, page, size: 8 }),
  );
  const clear = () => {
    setQ("");
    setStatus("");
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
      <div className="toolbar">
        <label className="searchbox">
          <Search size={18} />
          <Input
            aria-label="Szukaj zlecenia"
            placeholder="Szukaj pojazdu, rejestracji lub usługi"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </label>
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
        <label className="register-sort">
          Sortowanie
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="created-desc">Przyjęcie · od najnowszych</option>
            <option value="created-asc">Przyjęcie · od najstarszych</option>
            <option value="price-asc">Wycena · od najniższej</option>
            <option value="price-desc">Wycena · od najwyższej</option>
            <option value="due-asc">Odbiór · najwcześniejszy termin</option>
            <option value="due-desc">Odbiór · najpóźniejszy termin</option>
          </select>
        </label>
      </div>
      {error ? (
        <Failure message={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.items.length ? (
        <>
          <OrdersTable items={data.items} showDates />
          <div className="pagination">
            <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
              Poprzednia
            </Button>
            <span>
              {page} / {Math.ceil(data.total / data.size)} · {data.total} zleceń
            </span>
            <Button
              disabled={page * data.size >= data.total}
              onClick={() => setPage(page + 1)}
            >
              Następna
            </Button>
          </div>
        </>
      ) : (
        <Empty filtered={q || status} clear={clear} />
      )}
    </>
  );
}
