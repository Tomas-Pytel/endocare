"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, Mail, Eye, EyeOff, AlertCircle, Activity } from "lucide-react";
import { getHomePath } from "@/lib/auth/access";
import type { DemoAccount } from "@/lib/auth/demo-accounts";
import { AuthError, loginUser, wakeBackend } from "@/services/auth.service";
import { LoginFormValues, loginSchema } from "@/schemas/auth.schema";

interface LoginFormProps {
  demoAccounts: DemoAccount[];
}

export const LoginForm = ({ demoAccounts }: LoginFormProps) => {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    wakeBackend();
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const res = await loginUser(values.email, values.password);
      router.replace(getHomePath(res.role));
    } catch (error) {
      if (error instanceof AuthError && error.status === 401) {
        setServerError("Nesprávny e-mail alebo heslo.");
      } else if (error instanceof AuthError && error.status === 429) {
        setServerError(
          "Príliš veľa pokusov o prihlásenie. Skúste to znova o minútu.",
        );
      } else {
        setServerError("Server je nedostupný, skúste to neskôr.");
      }
    }
  };

  const loginAsDemo = (account: DemoAccount) => {
    setValue("email", account.email);
    setValue("password", account.password);
    void handleSubmit(onSubmit)();
  };

  return (
    <main className="min-h-screen bg-background flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-100">
        {/** Brand & Heading */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary text-white shadow-md mb-3">
            <Activity className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-foreground tracking-tight">
            EndoCare
          </h2>
          <p className="text-xs text-muted mt-1 font-medium">
            Ambulantný informačný systém pre endokrinologickú ambulanciu
          </p>
        </div>

        {/** Card */}
        <section className="bg-white rounded-xl border border-border shadow-sm p-6">
          {serverError && (
            <div
              role="alert"
              className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-danger text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          {/** noValidate: validation is handled by Zod, not the browser */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            {/** E-mail */}
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-medium text-foreground mb-1.5"
              >
                E-mailová adresa
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  placeholder="meno@endocare.sk"
                  aria-invalid={!!errors.email}
                  {...register("email")}
                  className={`w-full pl-9 pr-3 py-2 text-xs rounded-md border bg-white text-foreground focus:outline-hidden focus:ring-2 ${
                    errors.email
                      ? "border-rose-300 focus:ring-rose-200"
                      : "border-border focus:ring-[#0F766E]/40 focus:border-primary"
                  }`}
                />
              </div>
              {errors.email && (
                <p className="text-[11px] text-danger mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/** Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-foreground"
                >
                  Heslo
                </label>
                <span className="text-[11px] text-muted">
                  Zabudli ste heslo? Kontaktujte administrátora.
                </span>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  aria-invalid={!!errors.password}
                  {...register("password")}
                  className={`w-full pl-9 pr-9 py-2 text-xs rounded-md border bg-white text-foreground focus:outline-hidden focus:ring-2 ${
                    errors.password
                      ? "border-rose-300 focus:ring-rose-200"
                      : "border-border focus:ring-[#0F766E]/40 focus:border-primary"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Skryť heslo" : "Zobraziť heslo"}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-[11px] text-danger mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? "Overujem prihlásenie..." : "Prihlásiť sa"}
            </button>
          </form>
        </section>

        {demoAccounts.length > 0 && (
          <section
            aria-labelledby="demo-heading"
            className="mt-4 bg-white rounded-xl border border-border shadow-sm p-6"
          >
            <h3 id="demo-heading" className="text-xs font-semibold text-foreground">
              Vyskúšajte ukážku
            </h3>
            <p className="text-[11px] text-muted mt-1">
              Verejná ukážka so syntetickými dátami. Nezadávajte skutočné údaje
              pacientov.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {demoAccounts.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => loginAsDemo(account)}
                  className="px-3.5 py-2 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {account.label}
                </button>
              ))}
            </div>
          </section>
        )}

        <p className="text-center mt-6 text-[11px] text-slate-400">
          Systém v súlade s IEC 81001-5-1, GDPR a zákonom 153/2013 Z. z.
        </p>
      </div>
    </main>
  );
};
