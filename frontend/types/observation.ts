export interface VitalObservation {
  id: number;
  patient_id: number;
  encounter_id: number | null;
  lab_order_id: number | null;
  code_id: number;
  code: string;
  value_num: number | null;
  effective_at: string;
  issued_at: string;
  status: "preliminary" | "final" | "corrected" | "entered_in_error";
  interpretation: ObservationInterpretation | null;
  ref_low: number | null;
  ref_high: number | null;
  performer_id: number | null;
}
export type ObservationInterpretation = "L" | "N" | "H";

export interface ObservationCode {
  id: number;
  code: string;
  display_sk: string;
  category: "vital-signs" | "laboratory" | "imaging";
  unit: string | null;
  decimals: number | null;
}

export interface ReferenceRange {
  id: number;
  code_id: number;
  sex: "male" | "female" | null;
  age_min_days: number;
  age_max_days: number | null;
  low: number | null;
  high: number | null;
}
