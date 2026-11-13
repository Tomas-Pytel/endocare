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

export const changePasswordSchema = z
  .object({
    current_password: z
      .string()
      .min(1, "Zadajte súčasné heslo")
      .max(128),
    new_password: z
      .string()
      .min(8, "Nové heslo musí mať aspoň 8 znakov")
      .max(72, "Nové heslo môže mať najviac 72 znakov"),
    confirm_password: z
      .string()
      .min(1, "Potvrďte nové heslo"),
  })
  .refine((values) => values.confirm_password === values.new_password, {
    path: ["confirm_password"],
    message: "Heslá sa nezhodujú",
  })
  .refine((values) => values.new_password !== values.current_password, {
    path: ["new_password"],
    message: "Nové heslo musí byť iné ako súčasné",
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
