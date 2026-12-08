import Register from "@/components/Register";
import { statuses } from "@/lib/model";
export default async function Page({ searchParams }) {
  const p = await searchParams;
  const status = statuses.includes(p.status) ? p.status : "";
  const q = typeof p.q === "string" ? p.q.trim() : "";
  const overdue = p.overdue === "1";
  return (
    <Register
      key={JSON.stringify([status, q, overdue])}
      initialQ={q}
      initialOverdue={overdue}
      initialStatus={status}
      removed={p.usunieto === "1"}
    />
  );
}
