"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Activity,
  Mail,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { requestPasswordReset } from "@/services/auth.service";
import {
  ForgotPasswordFormValues,
  forgotPasswordSchema,
} from "@/schemas/auth.schema";

export default function ForgotPasswordForm() {
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null);

    try {
      const res = await requestPasswordReset(values.email);

      setSubmitted(true);
    } catch {
      setServerError(
        "Žiadosť sa nepodarilo spracovať. Skúste to znova neskôr.",
      );
    }
  };

  return (
    <main className="min-h-screen bg-background flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-100">
        {/** Brand & Heading */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary text-white shadow-md mb-3">
            <Activity className="w-6 h-6" />
          </div>

          <h1 className="text-2xl font-bold text-foreground tracking-tight">
            EndoCare
          </h1>

          <p className="text-xs text-muted mt-1 font-medium">
            Ambulantný informačný systém pre endokrinologickú ambulanciu
          </p>
        </div>

        {/** Card */}
        <section className="bg-white rounded-xl border border-border shadow-sm p-6">
          {submitted ? (
            <div className="text-center py-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 mb-4">
                <CheckCircle2 className="w-6 h-6" />
              </div>

              <h2 className="text-lg font-semibold text-foreground mb-2">
                Skontrolujte si e-mail
              </h2>

              <p className="text-xs text-muted leading-5 mb-6">
                Ak je zadaná adresa priradená k účtu, dostanete ďalšie pokyny na
                obnovenie hesla.
              </p>

              <Link
                href="/prihlasenie"
                className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Späť na prihlásenie
              </Link>
            </div>
          ) : (
            <>
              <h2 className="text-lg font-semibold text-foreground mb-2">
                Obnova hesla
              </h2>

              <p className="text-xs text-muted leading-5 mb-6">
                Zadajte e-mailovú adresu priradenú k vášmu účtu. Pošleme vám
                pokyny na obnovenie hesla.
              </p>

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
                      autoComplete="email"
                      placeholder="meno@endocare.sk"
                      aria-invalid={!!errors.email}
                      aria-describedby={
                        errors.email ? "email-error" : undefined
                      }
                      {...register("email")}
                      className={`w-full pl-9 pr-3 py-2 text-xs rounded-md border bg-white text-foreground focus:outline-hidden focus:ring-2 ${
                        errors.email
                          ? "border-rose-300 focus:ring-rose-200"
                          : "border-border focus:ring-[#0F766E]/40 focus:border-primary"
                      }`}
                    />
                  </div>

                  {errors.email && (
                    <p
                      id="email-error"
                      className="text-[11px] text-danger mt-1"
                    >
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting
                    ? "Spracúvam žiadosť..."
                    : "Odoslať pokyny na obnovu"}
                </button>

                <Link
                  href="/prihlasenie"
                  className="flex items-center justify-center gap-2 text-xs text-primary hover:underline pt-2"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Späť na prihlásenie
                </Link>
              </form>
            </>
          )}
        </section>

        <p className="text-center mt-6 text-[11px] text-slate-400">
          Systém na správu endokrinologickej ambulancie
        </p>
      </div>
    </main>
  );
}
