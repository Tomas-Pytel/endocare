import z from "zod";

export const patientSchema = z.object({
  given_name: z.string().trim().min(1, "Meno a priezvisko sú povinné"),
  family_name: z.string().trim().min(1, "Meno a priezvisko sú povinné"),
  birth_date: z
    .string()
    .min(1, "Dátum narodenia je povinný")
    .refine(
      (val) => new Date(val) <= new Date(),
      "Dátum narodenia nemôže byť v budúcnosti",
    ),
  sex: z.enum(["female", "male", "other", "unknown"]),
  rc: z
    .string()
    .trim()
    .min(1, "Rodné číslo je povinné")
    .regex(/^\d{6}\/\d{3,4}$/, "Rodné číslo musí byť vo formáte XXXXXX/XXXX"),
  insurer_code: z.enum(["24", "25", "27"]),
  phone: z.string().trim().default(""),
  email: z.string().trim().default(""),
  street: z.string().trim().default(""),
  city: z.string().trim().default(""),
  postal_code: z.string().trim().default(""),
  consentDataProcessing: z.boolean(),
  consentEzdravie: z.boolean(),
  consentResearch: z.boolean(),
});

// Use the schema input type so defaultValues and resolver align with optional/defaulted fields.
export type NewPatientFormValues = z.input<typeof patientSchema>;
