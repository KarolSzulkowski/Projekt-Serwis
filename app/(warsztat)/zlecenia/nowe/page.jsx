import { OrderForm } from "@/components/Order";
import { currentLogin } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
export default async function Page({ searchParams }) {
  if ((await currentLogin()) !== "pracownik") redirect("/zlecenia");
  const id = Number((await searchParams).pojazd);
  const vehicle = Number.isSafeInteger(id)
    ? db().prepare("SELECT plate,model FROM vehicles WHERE id=?").get(id)
    : null;
  return <OrderForm vehicle={vehicle} />;
}
