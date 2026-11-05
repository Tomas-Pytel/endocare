import { z } from "zod";

export const waitingRoomEntrySchema = z.object({
  doctor_id: z.number({ invalid_type_error: "Vyberte ošetrujúceho lekára" })
    .int()
    .positive("Vyberte ošetrujúceho lekára"),
  reason: z
    .string()
    .trim()
    .min(1, "Zadajte príčinu návštevy")
    .max(255, "Príčina môže mať najviac 255 znakov"),
});

export type WaitingRoomEntryFormValues = z.infer<
  typeof waitingRoomEntrySchema
>;
