import { redirect } from "next/navigation";
import { signedIn } from "@/lib/auth";
import { hasAccounts } from "@/lib/accounts";
import LoginForm from "@/components/LoginForm";
export const dynamic = "force-dynamic";
export default async function LoginPage() {
  if (await signedIn()) redirect("/");
  return <LoginForm setup={!hasAccounts()} />;
}
