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
}).superRefine((patient, context) => {
  if (
    patient.birth_number !== undefined &&
    /^\d{6}\/\d{3,4}$/.test(patient.birth_number) &&
    /^\d{4}-\d{2}-\d{2}$/.test(patient.birth_date) &&
    !birthNumberMatches(patient.birth_number, patient.birth_date, patient.sex)
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["birth_number"],
      message:
        "Rodné číslo nezodpovedá dátumu narodenia a pohlaviu (žena: mesiac + 50)",
    });
  }
});

// Rovnaké pravidlo ako na backende: prvých 6 číslic RČ = RRMMDD z dátumu narodenia,
// žena má k mesiacu pripočítaných 50; pri pohlaví other/unknown sa pripúšťajú obe možnosti.
function birthNumberMatches(
  birthNumber: string,
  birthDate: string,
  sex: "female" | "male" | "other" | "unknown",
): boolean {
  const year = Number(birthNumber.slice(0, 2));
  const month = Number(birthNumber.slice(2, 4));
  const day = Number(birthNumber.slice(4, 6));
  const birthYear = Number(birthDate.slice(0, 4));
  const birthMonth = Number(birthDate.slice(5, 7));
  const birthDay = Number(birthDate.slice(8, 10));

  if (year !== birthYear % 100 || day !== birthDay) return false;

  if (sex === "male") return month === birthMonth;
  if (sex === "female") return month === birthMonth + 50;
  return month === birthMonth || month === birthMonth + 50;
}

export const createPatientSchema = patientSchema.refine(
  (patient) => patient.consentDataProcessing,
  {
    path: ["consentDataProcessing"],
    message: "Súhlas so spracovaním osobných údajov je povinný",
  },
);

// Use the schema input type so defaultValues and resolver align with optional/defaulted fields.
export type NewPatientFormValues = z.input<typeof patientSchema>;
