import { redirect } from "next/navigation";
import { currentLogin } from "@/lib/auth";
import Shell from "@/components/Shell";
export default async function WorkshopLayout({ children }) {
  const login = await currentLogin();
  if (!login) redirect("/logowanie");
  return <Shell login={login}>{children}</Shell>;
}
