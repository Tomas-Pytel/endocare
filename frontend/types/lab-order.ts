import type { PatientSummary } from "@/types/patient";

export type LabOrderStatus = "active" | "completed";
export type LabOrderPriority = "routine" | "urgent";
export interface LabOrder {
  id: number;
  patient_id: number;
  patient: PatientSummary;
  encounter_id: number;
  requester_id: number;
  status: LabOrderStatus;
  priority: LabOrderPriority;
  fasting: boolean;
  requested_at: string;
  specimen_barcode: string | null;
  collected_at: string | null;
  collected_by_id: number | null;
  code_ids: number[];
}
