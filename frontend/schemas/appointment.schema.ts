import { z } from "zod";

export const appointmentDetailsSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Zadajte príčinu návštevy")
    .max(255, "Príčina môže mať najviac 255 znakov"),
  note: z
    .string()
    .trim()
    .max(255, "Poznámka môže mať najviac 255 znakov"),
});

export const appointmentSchema = appointmentDetailsSchema.extend({
  patient_id: z.number().int().positive("Vyberte pacienta pre rezerváciu."),
});

export type AppointmentDetailsFormValues = z.infer<
  typeof appointmentDetailsSchema
>;
export type AppointmentFormValues = z.infer<typeof appointmentSchema>;
