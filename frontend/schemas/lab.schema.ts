import { z } from "zod";

const positiveValueMessage = "Zadajte platnú kladnú hodnotu";

export const labOrderSchema = z.object({
  encounter_id: z
    .number({ invalid_type_error: "Vyberte pacienta" })
    .int("Vyberte pacienta")
    .positive("Vyberte pacienta"),
  code_ids: z
    .array(z.coerce.number())
    .min(1, "Vyberte aspoň jedno laboratórne vyšetrenie"),
  priority: z.enum(["routine", "urgent"]),
  fasting: z.boolean(),
});

export type LabOrderFormInput = z.input<typeof labOrderSchema>;
export type LabOrderFormValues = z.output<typeof labOrderSchema>;

export const specimenCollectionSchema = z.object({
  specimen_barcode: z
    .string()
    .trim()
    .min(1, "Čiarový kód skúmavky je povinný")
    .max(50, "Čiarový kód môže mať najviac 50 znakov"),
});

export type SpecimenCollectionFormInput = z.input<
  typeof specimenCollectionSchema
>;
export type SpecimenCollectionFormValues = z.output<
  typeof specimenCollectionSchema
>;

export const labResultsSchema = z.object({
  results: z.array(
    z.object({
      code_id: z.number(),
      value: z
        .string()
        .trim()
        .min(1, positiveValueMessage)
        .transform((value) => Number(value))
        .refine(
          (value) => Number.isFinite(value) && value > 0,
          positiveValueMessage,
        ),
    }),
  ),
});

export type LabResultsFormInput = z.input<typeof labResultsSchema>;
export type LabResultsFormValues = z.output<typeof labResultsSchema>;
