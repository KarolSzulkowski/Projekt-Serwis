"use client";

import Link from "next/link";
import {
  ArrowRight,
  AlarmClock,
  BellRing,
  CalendarDays,
  ChevronRight,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import CountUp from "@/components/react-bits/CountUp";
import { useResource } from "@/lib/client";
import { statuses } from "@/lib/model";
import {
  PageTitle,
  AddLink,
  Empty,
  Failure,
  Loading,
  OrdersTable,
} from "./Common";
import "./dashboard.css";

const activeStatuses = statuses.slice(0, 3);
const statusLink = (status) => "/zlecenia?status=" + encodeURIComponent(status);
const dateLabel = (day, options) =>
  new Date(day + "T12:00:00").toLocaleDateString("pl-PL", options);

function WorkshopSummary({ counts, overdue }) {
  const reduced = useReducedMotion();
  const open = activeStatuses.reduce((sum, status) => sum + counts[status], 0);
  let end = 0;
  const sectors = activeStatuses.flatMap((status, i) => {
    if (!counts[status]) return [];
    const start = end;
    end += (counts[status] / open) * 100;
    return [`var(--work-stage-${i}) ${start}% ${end}%`];
  });

  return (
    <section
      className="work-panel work-summary"
      aria-labelledby="work-summary-title"
    >
      <header className="work-panel-heading">
        <h2 id="work-summary-title">Stan warsztatu</h2>
      </header>
      <div className="work-summary-body">
        <div
          className="work-ring"
          style={
            open
              ? { backgroundImage: `conic-gradient(${sectors.join(",")})` }
              : undefined
          }
        >
          <div className="work-ring-value">
            <strong>
              <span className="visually-hidden">{open}</span>
              <span aria-hidden="true">
                {reduced ? open : <CountUp to={open} duration={0.65} />}
              </span>
            </strong>
            <span>Otwarte zlecenia</span>
          </div>
        </div>
        <ul className="work-legend">
          {activeStatuses.map((status, i) => (
            <li key={status}>
              <Link href={statusLink(status)}>
                <i
                  aria-hidden="true"
                  style={{ backgroundColor: `var(--work-stage-${i})` }}
                />
                <span>{status}</span>
                <b>{counts[status]}</b>
                <ChevronRight size={14} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <Link
        href="/zlecenia?overdue=1"
        className={"work-overdue" + (overdue ? " has-overdue" : "")}
      >
        <AlarmClock size={16} /> <span>Po terminie odbioru</span>
        <strong>{overdue}</strong>
        <ChevronRight size={15} />
      </Link>
    </section>
  );
}

function IntakeChart({ week }) {
  const total = week.reduce((sum, entry) => sum + entry.count, 0);
  const max = Math.max(2, ...week.map((entry) => entry.count));
  const top = 2 * Math.ceil(max / 2);
  const shortDay = { day: "numeric", month: "short" };
  return (
    <section
      className="work-panel work-intake"
      aria-labelledby="work-intake-title"
    >
      <header className="work-panel-heading">
        <h2 id="work-intake-title">Przyjęcia w tygodniu</h2>
        <span className="work-date-range">
          <CalendarDays size={14} aria-hidden="true" />
          {dateLabel(week[0].day, shortDay)} –{" "}
          {dateLabel(week.at(-1).day, shortDay)}
        </span>
      </header>
      <div className="work-chart-total">
        <strong>{total}</strong>
        <span>Przyjęte zlecenia</span>
      </div>
      <div className="work-chart">
        <div className="work-chart-axis" aria-hidden="true">
          <span>{top}</span>
          <span>{top / 2}</span>
          <span>0</span>
        </div>
        <ol
          className="work-chart-bars"
          aria-label="Liczba przyjętych zleceń według dnia"
        >
          {week.map(({ day, count }, i) => (
            <li
              className={i === week.length - 1 ? "work-current-day" : undefined}
              key={day}
            >
              <span className="visually-hidden">
                {dateLabel(day, { day: "numeric", month: "long" })} · liczba
                przyjęć {count}
              </span>
              <div className="work-bar-space" aria-hidden="true">
                <div
                  className="work-bar"
                  style={{ height: (count / top) * 100 + "%" }}
                >
                  <b>{count}</b>
                </div>
              </div>
              <span className="work-bar-label" aria-hidden="true">
                {dateLabel(day, { weekday: "short" })}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { data, error, reload } = useResource("/api/overview");
  return (
    <div className="work-dashboard">
      <PageTitle title="Dyspozytornia">
        <AddLink />
      </PageTitle>
      {error ? (
        <Failure message={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <div className="work-dashboard-panels">
            <WorkshopSummary counts={data.counts} overdue={data.overdue} />
            <IntakeChart week={data.week} />
          </div>
          <section
            className="work-panel work-recent"
            aria-labelledby="work-recent-title"
          >
            <header className="work-panel-heading">
              <h2 id="work-recent-title">Ostatnie zlecenia</h2>
              <Link href="/zlecenia" className="work-table-link">
                Cały rejestr <ArrowRight size={16} />
              </Link>
            </header>
            {data.latest.length ? (
              <OrdersTable items={data.latest} />
            ) : (
              <Empty />
            )}
          </section>
          {data.settings.notifications.pickup &&
            data.counts["Do odbioru"] > 0 && (
              <Link className="work-pickup" href={statusLink("Do odbioru")}>
                <BellRing size={16} />{" "}
                <span>
                  Gotowe do odbioru · <b>{data.counts["Do odbioru"]}</b>
                </span>
                <ArrowRight size={16} />
              </Link>
            )}
        </>
      )}
    </div>
  );
}
