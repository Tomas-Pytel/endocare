import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Zadajte e-mailovú adresu")
    .max(255, "E-mailová adresa je príliš dlhá")
    .email("Zadajte platnú e-mailovú adresu"),
  password: z
    .string()
    .min(1, "Heslo je povinné")
    .max(128, "Heslo je príliš dlhé"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().email("Zadajte platnú e-mailovú adresu."),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
