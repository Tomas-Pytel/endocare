import { z } from "zod";

export const amendmentSchema = z.object({
  note: z
    .string()
    .trim()
    .min(1, "Zadajte text dodatku")
    .max(4000, "Dodatok môže mať najviac 4 000 znakov"),
});

export type AmendmentFormInput = z.input<typeof amendmentSchema>;
export type AmendmentFormValues = z.output<typeof amendmentSchema>;

const optionalText = (maxLength: number, message: string) =>
  z
    .string()
    .max(maxLength, message)
    .transform((value) => value.trim() || null);

const optionalLobeVolume = z
  .string()
  .transform((value) => value.trim())
  .refine((value) => {
    if (value === "") return true;

    const number = Number(value);
    return (
      Number.isFinite(number) &&
      number >= 0.1 &&
      number <= 200 &&
      Math.abs(number * 10 - Math.round(number * 10)) < 1e-8
    );
  }, "Objem laloka musí byť v rozsahu 0,1 – 200,0 mL")
  .transform((value) => (value === "" ? null : Number(value)));

const prescriptionSchema = z.object({
  drug_id: z.number(),
  dosage_text: z
    .string()
    .trim()
    .min(1, "Dávkovanie je povinné")
    .max(255, "Dávkovanie môže mať najviac 255 znakov"),
  packs: z
    .string()
    .trim()
    .refine((value) => /^\d+$/.test(value), {
      message: "Počet balení musí byť celé číslo 1 – 99",
    })
    .transform(Number)
    .refine((value) => value >= 1 && value <= 99, {
      message: "Počet balení musí byť celé číslo 1 – 99",
    }),
  is_chronic: z.boolean(),
  previous_request_id: z.number().nullable(),
});

export const examinationSchema = z.object({
  content: z.object({
    anamnesis: optionalText(
      10000,
      "Anamnéza môže mať najviac 10 000 znakov",
    ),
    objective: optionalText(
      10000,
      "Objektívny nález môže mať najviac 10 000 znakov",
    ),
    evaluation: optionalText(
      10000,
      "Zhodnotenie môže mať najviac 10 000 znakov",
    ),
    recommendations: optionalText(
      10000,
      "Odporúčania môžu mať najviac 10 000 znakov",
    ),
    usg: z
      .object({
        right_lobe_vol_ml: optionalLobeVolume,
        left_lobe_vol_ml: optionalLobeVolume,
        tirads: z.enum(["", "1", "2", "3", "4", "5"]).transform((value) =>
          value === "" ? null : Number(value),
        ),
        findings: optionalText(
          4000,
          "Nález môže mať najviac 4 000 znakov",
        ),
      })
      .transform((usg) =>
        Object.values(usg).every((value) => value === null) ? null : usg,
      ),
  }),
  icd10_ids: z
    .array(z.number())
    .refine((ids) => new Set(ids).size === ids.length, {
      message: "Diagnóza je v zozname dvakrát",
    }),
  prescriptions: z.array(prescriptionSchema).superRefine((prescriptions, ctx) => {
    const drugIds = new Set<number>();
    prescriptions.forEach((prescription, index) => {
      if (drugIds.has(prescription.drug_id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [index, "drug_id"],
          message: "Liek je v predpise dvakrát",
        });
      }
      drugIds.add(prescription.drug_id);
    });
  }),
});

export type ExaminationFormInput = z.input<typeof examinationSchema>;
export type ExaminationFormValues = z.output<typeof examinationSchema>;
