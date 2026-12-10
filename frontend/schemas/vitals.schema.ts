import { z } from "zod";

// Všetky vitálne funkcie sú povinné, aby každý záznam obsahoval úplnú sadu meraní.
const requiredMeasurement = (
  min: number,
  max: number,
  message: string,
  options: { integer?: boolean; step?: number } = {},
) =>
  z
    .string()
    .trim()
    .min(1, "Hodnota je povinná")
    .refine((value) => {
      const number = Number(value);
      if (!Number.isFinite(number) || number < min || number > max) {
        return false;
      }

      if (options.integer && !Number.isInteger(number)) {
        return false;
      }

      if (options.step) {
        const stepsFromMin = (number - min) / options.step;
        return Math.abs(stepsFromMin - Math.round(stepsFromMin)) < 1e-8;
      }

      return true;
    }, message)
    .transform((value) => Number(value));

export const vitalsSchema = z
  .object({
    weight: requiredMeasurement(
      2,
      300,
      "Hmotnosť musí byť v rozsahu 2,0 – 300,0 kg",
      { step: 0.1 },
    ),
    height: requiredMeasurement(
      40,
      250,
      "Výška musí byť v rozsahu 40 – 250 cm",
      { integer: true },
    ),
    sys: requiredMeasurement(
      40,
      300,
      "Systolický tlak musí byť v rozsahu 40 – 300 mm Hg",
      { integer: true },
    ),
    dia: requiredMeasurement(
      20,
      200,
      "Diastolický tlak musí byť v rozsahu 20 – 200 mm Hg",
      { integer: true },
    ),
    pulse: requiredMeasurement(
      20,
      250,
      "Tepová frekvencia musí byť v rozsahu 20 – 250 /min",
      { integer: true },
    ),
  })
  .superRefine((values, context) => {
    if (
      values.sys >= 40 &&
      values.sys <= 300 &&
      Number.isInteger(values.sys) &&
      values.dia >= 20 &&
      values.dia <= 200 &&
      Number.isInteger(values.dia) &&
      values.sys <= values.dia
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sys"],
        message: "Systolický tlak musí byť vyšší ako diastolický",
      });
    }
  });

export type VitalsFormInput = z.input<typeof vitalsSchema>;
export type VitalsFormValues = z.output<typeof vitalsSchema>;
