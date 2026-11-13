import type { PatientSummary } from "@/types/patient";

export type AppointmentStatus =
  | "booked"
  | "arrived"
  | "fulfilled"
  | "cancelled"
  | "noshow";

export interface Appointment {
  id: number;
  patient_id: number;
  patient: PatientSummary;
  slot_id: number;
  doctor_id: number;
  booked_by_id: number;
  status: AppointmentStatus;
  reason: string | null;
  note: string | null;
  created_at: string;
}

export type SlotStatus = "free" | "busy" | "blocked";
export interface Slot {
  id: number;
  doctor_id: number;
  start_at: string;
  end_at: string;
  status: SlotStatus;
}
