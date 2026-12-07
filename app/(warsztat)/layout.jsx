import { redirect } from "next/navigation";
import { signedIn } from "@/lib/auth";
import Shell from "@/components/Shell";
export default async function WorkshopLayout({ children }) {
  if (!(await signedIn())) redirect("/logowanie");
  return <Shell>{children}</Shell>;
}
