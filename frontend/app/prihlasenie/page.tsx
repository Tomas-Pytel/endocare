import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { DEMO_ACCOUNTS } from "@/lib/auth/demo-accounts";

export const metadata: Metadata = { title: "Prihlásenie" };

export default function LoginPage() {
  const isDemo = process.env.DEMO_MODE === "true";

  return <LoginForm demoAccounts={isDemo ? DEMO_ACCOUNTS : []} />;
}
