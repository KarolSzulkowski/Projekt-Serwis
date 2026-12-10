import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/auth";
import Shell from "@/components/Shell";
export default async function WorkshopLayout({ children }) {
  const staff = await currentStaff();
  if (!staff) redirect("/logowanie");
  return <Shell staff={{ ...staff }}>{children}</Shell>;
}
