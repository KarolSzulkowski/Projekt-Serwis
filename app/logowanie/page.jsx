import { redirect } from "next/navigation";
import { signedIn, hasEmployee, hasDemoAdmin } from "@/lib/auth";
import LoginForm from "@/components/LoginForm";
export const dynamic = "force-dynamic";
export default async function LoginPage() {
  if (await signedIn()) redirect("/");
  return <LoginForm setup={!hasEmployee()} demo={hasDemoAdmin()} />;
}
