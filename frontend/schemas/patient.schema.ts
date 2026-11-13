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
  birth_number: z
    .string()
    .optional()
    .transform((value) => value?.trim() || undefined)
    .pipe(
      z
        .string()
        .regex(
          /^\d{6}\/\d{3,4}$/,
          "Rodné číslo musí byť vo formáte XXXXXX/XXXX",
        )
        .optional(),
    ),
  insurer_code: z
    .union([z.enum(["24", "25", "27"]), z.literal("")])
    .optional()
    .transform((value) => value || undefined),
  phone: z.string().trim().default(""),
  email: z
    .string()
    .trim()
    .default("")
    .refine(
      (value) => value === "" || z.string().email().safeParse(value).success,
      "Zadajte platnú e-mailovú adresu",
    ),
  street: z.string().trim().default(""),
  city: z.string().trim().default(""),
  postal_code: z.string().trim().default(""),
  consentDataProcessing: z.boolean(),
  consentEzdravie: z.boolean(),
  consentResearch: z.boolean(),
});

export const createPatientSchema = patientSchema.refine(
  (patient) => patient.consentDataProcessing,
  {
    path: ["consentDataProcessing"],
    message: "Súhlas so spracovaním osobných údajov je povinný",
  },
);

// Use the schema input type so defaultValues and resolver align with optional/defaulted fields.
export type NewPatientFormValues = z.input<typeof patientSchema>;
