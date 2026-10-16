import { z } from "zod";

const optionalMeasurement = (
  min: number,
  max: number,
  message: string,
  options: { integer?: boolean; step?: number } = {},
) =>
  z
    .string()
    .refine((value) => {
      const normalized = value.trim();
      if (normalized === "") return true;

      const number = Number(normalized);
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
    .transform((value) => {
      const normalized = value.trim();
      return normalized === "" ? undefined : Number(normalized);
    });

export const vitalsSchema = z
  .object({
    weight: optionalMeasurement(
      2,
      300,
      "Hmotnosť musí byť v rozsahu 2,0 – 300,0 kg",
      { step: 0.1 },
    ),
    height: optionalMeasurement(
      40,
      250,
      "Výška musí byť v rozsahu 40 – 250 cm",
      { integer: true },
    ),
    sys: optionalMeasurement(
      40,
      300,
      "Systolický tlak musí byť v rozsahu 40 – 300 mm Hg",
      { integer: true },
    ),
    dia: optionalMeasurement(
      20,
      200,
      "Diastolický tlak musí byť v rozsahu 20 – 200 mm Hg",
      { integer: true },
    ),
    pulse: optionalMeasurement(
      20,
      250,
      "Tepová frekvencia musí byť v rozsahu 20 – 250 /min",
      { integer: true },
    ),
  })
  .superRefine((values, context) => {
    if (
      values.sys !== undefined &&
      values.dia !== undefined &&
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
