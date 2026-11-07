import type { PatientSummary } from "@/types/patient";

export type EncounterStatus =
  | "arrived"
  | "in_progress"
  | "finished"
  | "cancelled";

export type EncounterClass = "consultation" | "blood_draw";

export interface Encounter {
  id: number;
  patient_id: number;
  patient: PatientSummary;
  appointment_id: number | null;
  doctor_id: number | null;
  nurse_id: number | null;
  class: EncounterClass;
  status: EncounterStatus;
  arrived_at: string;
  started_at: string | null;
  reason: string | null;
}
