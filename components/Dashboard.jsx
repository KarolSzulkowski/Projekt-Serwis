"use client";
import Link from "next/link";
import { ArrowRight, Activity, Flag } from "lucide-react";
import { useReducedMotion } from "motion/react";
import CountUp from "@/components/react-bits/CountUp";
import { useResource } from "@/lib/client";
import { statuses } from "@/lib/model";
import {
  PageTitle,
  AddLink,
  Loading,
  Failure,
  Empty,
  OrdersTable,
} from "./Common";
function Chart({ week }) {
  const max = Math.max(1, ...week.map((d) => d.count));
  const sum = week.reduce((s, d) => s + d.count, 0);
  return (
    <section className="activity">
      <div className="section-lead">
        <Activity size={17} />
        <h2>Przyjęcia w tygodniu</h2>
      </div>
      <div className="chart-caption">
        <span>{sum} przyjęć</span>
        <span>ostatnie 7 dni</span>
      </div>
      <div className="chart" aria-label="Liczba przyjęć w kolejnych dniach">
        {week.map(({ day, count }, i) => (
          <div className={"bar-col " + (i === 6 ? "current" : "")} key={day}>
            <div className="bar-well">
              <div
                className="bar"
                style={{ height: count ? (count / max) * 75 + "%" : 2 }}
              >
                <b>{count}</b>
              </div>
            </div>
            <span>
              {new Date(day + "T12:00:00").toLocaleDateString("pl-PL", {
                weekday: "short",
              })}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
export default function Dashboard() {
  const { data, error, reload } = useResource("/api/overview");
  const reduced = useReducedMotion();
  const open = data
    ? statuses.slice(0, 3).reduce((s, k) => s + data.counts[k], 0)
    : 0;
  return (
    <>
      <PageTitle title="Dyspozytornia">
        <AddLink />
      </PageTitle>
      {error ? (
        <Failure message={error} retry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <div className="instrument">
            <section className="shift">
              <div className="section-lead">
                <Flag size={17} />
                <h2>Stan warsztatu</h2>
              </div>
              <div className="reading">
                <strong aria-label={open + " otwartych zleceń"}>
                  <span aria-hidden="true">
                    {reduced ? open : <CountUp to={open} duration={0.65} />}
                  </span>
                </strong>
                <span>
                  Otwarte
                  <br />
                  zlecenia
                </span>
              </div>
              <div className="breakdown">
                {statuses.slice(0, 3).map((s, i) => (
                  <Link
                    key={s}
                    href={"/zlecenia?status=" + encodeURIComponent(s)}
                  >
                    <span className={"tick tick" + i} />
                    <b>{String(data.counts[s]).padStart(2, "0")}</b>
                    <small>{s}</small>
                  </Link>
                ))}
              </div>
            </section>
            <Chart week={data.week} />
          </div>
          <section className="register">
            <div className="section-head">
              <h2>Ostatnie zlecenia</h2>
              <Link href="/zlecenia">
                Cały rejestr <ArrowRight size={16} />
              </Link>
            </div>
            {data.latest.length ? (
              <OrdersTable items={data.latest} />
            ) : (
              <Empty />
            )}
          </section>
          {data.settings.notifications.pickup &&
            data.counts["Do odbioru"] > 0 && (
              <Link
                className="pickup"
                href={"/zlecenia?status=" + encodeURIComponent("Do odbioru")}
              >
                <Flag size={16} /> Gotowe do odbioru ·{" "}
                {data.counts["Do odbioru"]} <ArrowRight size={16} />
              </Link>
            )}
        </>
      )}
    </>
  );
}
