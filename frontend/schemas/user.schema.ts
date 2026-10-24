import { z } from "zod";

export const userSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Zadajte e-mailovú adresu")
    .max(255, "E-mailová adresa môže mať najviac 255 znakov")
    .email("Zadajte platnú e-mailovú adresu"),
  given_name: z
    .string()
    .trim()
    .min(1, "Meno je povinné")
    .max(100, "Meno môže mať najviac 100 znakov"),
  family_name: z
    .string()
    .trim()
    .min(1, "Priezvisko je povinné")
    .max(100, "Priezvisko môže mať najviac 100 znakov"),
  role: z.enum(["ADMIN", "DOCTOR", "NURSE", "RECEPTION"]),
  license_number: z
    .string()
    .trim()
    .max(20, "Číslo licencie môže mať najviac 20 znakov"),
  specialty: z
    .string()
    .trim()
    .max(100, "Špecializácia môže mať najviac 100 znakov"),
});

export type UserFormValues = z.infer<typeof userSchema>;
