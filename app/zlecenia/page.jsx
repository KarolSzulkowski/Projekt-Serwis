import Register from "@/components/Register";
import { statuses } from "@/lib/model";
export default async function Page({ searchParams }) {
  const p = await searchParams;
  const status = statuses.includes(p.status) ? p.status : "";
  return (
    <Register
      key={status}
      initialStatus={status}
      removed={p.usunieto === "1"}
    />
  );
}
