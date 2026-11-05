import { z } from "zod";

export const appointmentSchema = z.object({
  patient_id: z.number().int().positive("Vyberte pacienta pre rezerváciu."),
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

export type AppointmentFormValues = z.infer<typeof appointmentSchema>;
