import { mayAdvise } from "@/lib/roles";
import { OrderForm } from "@/components/Order";
import { currentStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
export default async function Page({ searchParams }) {
  if (!mayAdvise((await currentStaff())?.role)) redirect("/zlecenia");
  const id = Number((await searchParams).pojazd);
  const vehicle = Number.isSafeInteger(id)
    ? db().prepare("SELECT plate,model FROM vehicles WHERE id=?").get(id)
    : null;
  return <OrderForm vehicle={vehicle} />;
}
