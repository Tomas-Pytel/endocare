import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Prihlásenie" };

export default function LoginPage() {
  return <LoginForm isDemo={process.env.DEMO_MODE === "true"} />;
}
