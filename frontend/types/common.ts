import { LucideIcon } from "lucide-react";
import { RoleCode } from "./auth";

export type EncounterStatus =
  | "arrived"
  | "in_progress"
  | "finished"
  | "cancelled";

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  count?: number;
}

export type AppSection =
  | "cakaren"
  | "pacienti"
  | "kalendar"
  | "vitaly"
  | "ziadanky"
  | "vysledky"
  | "pacient-karta"
  | "vysetrenie"
  | "dokumenty"
  | "pouzivatelia"
  | "audit";

export type InsurerCode = "24" | "25" | "27"; // 24 = Dôvera, 25 = VšZP, 27 = Union

export interface PatientConsents {
  treatment: { granted: boolean; date: string };
  data_processing: { granted: boolean; date: string };
  ezdravie_share: { granted: boolean; date: string };
  research: { granted: boolean; date: string };
}

export interface Patient {
  id: number;
  given_name: string;
  family_name: string;
  birth_date: string;
  sex: "male" | "female" | "other" | "unknown";
  insurer_code: InsurerCode;
  rc: string;
  phone?: string;
  email?: string;
  address?: {
    street: string;
    city: string;
    postal_code: string;
    country: string;
  };
  consents: PatientConsents;
  active: boolean;
  version?: number;
  created_at?: string;
}

export interface AppUser {
  id: number;
  role: RoleCode;
  email: string;
  given_name: string;
  family_name: string;
  license_number?: string;
  specialty?: string;
  status: "active" | "locked" | "disabled";
  last_login_at?: string;
  token_version?: number;
}

export type EncounterClass = "consultation" | "blood_draw";

export interface Encounter {
  id: number;
  patient_id: number;
  appointment_id?: number;
  doctor_id?: number;
  nurse_id?: number;
  class: EncounterClass;
  status: EncounterStatus;
  arrived_at: string;
  started_at?: string;
  ended_at?: string;
  reason?: string;
}

export type AppointmentStatus =
  | "booked"
  | "arrived"
  | "fulfilled"
  | "cancelled"
  | "noshow";

export interface Appointment {
  id: number;
  patient_id: number;
  slot_id: number;
  booked_by_id: number;
  status: AppointmentStatus;
  reason?: string;
  note?: string;
  cancelled_reason?: string;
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

export interface VitalObservation {
  id: number;
  patient_id: number;
  encounter_id: number;
  code_id: number;
  value_num: number;
  effective_at: string;
  issued_at: string;
  status: "final";
  interpretation?: ObservationInterpretation;
  ref_low?: number;
  ref_high?: number;
  source: "clinic";
}
export type ObservationInterpretation = "LL" | "L" | "N" | "H" | "HH";

export type LabOrderStatus = "active" | "completed" | "revoked";
export type LabOrderPriority = "routine" | "urgent";
export interface LabOrder {
  id: number;
  patient_id: number;
  encounter_id: number;
  requester_id: number;
  status: LabOrderStatus;
  priority: LabOrderPriority;
  fasting: boolean;
  requested_at: string;
  specimen_barcode?: string;
  collected_at?: string;
  collected_by_id?: number;
  completed_at?: string;
  items: number[];
  note?: string;
}

export interface ObservationCode {
  id: number;
  system: "LOINC" | "LOCAL";
  code: string;
  display_sk: string;
  category: "vital-signs" | "laboratory" | "imaging";
  unit?: string;
  decimals?: number;
}

export interface ReferenceRange {
  code_id: number;
  sex?: "male" | "female";
  low: number;
  high: number;
  critical_low?: number;
  critical_high?: number;
}

export interface LabObservation {
  id: number;
  patient_id: number;
  code_id: number;
  encounter_id: number;
  lab_order_id: number;
  performer_id: number;
  value_num: number;
  effective_at: string;
  issued_at: string;
  status: "final";
  interpretation: ObservationInterpretation;
  ref_low?: number;
  ref_high?: number;
  source: "lab";
}

export interface ClinicalDocumentContent {
  anamnesis: string;
  objective: string;
  evaluation: string;
  recommendations: string;
  diagnoses?: { icd10Id: number; role: "primary" | "secondary" }[];
  prescriptions?: {
    drugId: number;
    dosageText: string;
    packs: number;
    isChronic: boolean;
  }[];
  usg?: {
    right_lobe_vol_ml?: number;
    left_lobe_vol_ml?: number;
    tirads?: number;
    findings?: string;
  };
}

export interface ClinicalDocument {
  id: number;
  patient_id: number;
  encounter_id: number;
  author_id: number;
  previous_id?: number;
  type_code: string;
  template_code: "ENDO_CHECKUP" | "USG_THYROID" | "AMENDMENT";
  title: string;
  status: "draft" | "final" | "amended";
  content: ClinicalDocumentContent;
  signed_at?: string;
  version: number;
  created_at: string;
}

export interface Condition {
  id: number;
  patient_id: number;
  icd10_id: number;
  icd10: ICD10;
  clinical_status: "active" | "remission" | "resolved";
  onset_date?: string;
  recorded_by_id: number;
  recorded_at: string;
  note?: string;
}

export interface ICD10 {
  id: number;
  code: string;
  display_sk: string;
  display_en?: string;
}

export interface MedicationRequest {
  id: number;
  patient_id: number;
  encounter_id: number;
  prescriber_id: number;
  drug_id: number;
  drug: Drug;
  previous_request_id?: number;
  reason_condition_id?: number;
  status: "draft" | "active" | "stopped" | "completed" | "entered_in_error";
  is_chronic: boolean;
  dose_value?: number;
  dose_unit?: string;
  frequency_per_day?: number;
  dosage_text: string;
  packs: number;
  valid_from: string;
  valid_to?: string;
  note?: string;
  created_at: string;
}

export interface Observation {
  id: number;
  patient_id: number;
  code_id: number;
  encounter_id?: number;
  lab_order_id?: number;
  panel_id?: number;
  replaces_id?: number;
  performer_id?: number;
  value_num: number;
  effective_at: string; // ISO
  issued_at: string;
  status: "preliminary" | "final" | "corrected" | "entered_in_error";
  interpretation?: ObservationInterpretation;
  ref_low?: number;
  ref_high?: number;
  source: "clinic" | "lab" | "home_device";
}

export interface Drug {
  id: number;
  sukl_code: string;
  name: string;
  atc_code: string;
  active_substance?: string;
  strength?: string;
  form?: string;
  pack_size?: string;
  reimbursed: boolean;
}

export interface LabResultItem {
  codeId: number;
  codeName: string;
  value: number;
  unit: string;
  refLow?: number;
  refHigh?: number;
  interpretation: "LL" | "L" | "N" | "H" | "HH";
  isCritical: boolean;
}

export interface LabNotification {
  id: string;
  orderId?: number;
  encounterId?: number;
  patientId: number;
  patientName: string;
  patientRc: string;
  laboratoryName: string;
  specimenBarcode: string;
  deliveredAt: string;
  priority: "critical" | "urgent" | "routine";
  status: "unread" | "read" | "acknowledged";
  targetRoles: string[];
  title: string;
  summary: string;
  results: LabResultItem[];
  hasCriticalValues: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
}

export interface CdssAlert {
  id: number;
  patient_id: number;
  encounter_id?: number;
  observation_id?: number;
  alert_type: string;
  severity: "critical" | "warning" | "info";
  message: string;
  created_at: string;
  acknowledged_by_id?: number;
  acknowledged_at?: string;
}

export type ExaminationDiagnosis = {
  icd10Id: number;
  role: "primary" | "secondary";
};
export type ExaminationPrescription = {
  drugId: number;
  dosageText: string;
  packs: number;
  isChronic: boolean;
};

export interface ExaminationDefaults {
  content: ClinicalDocumentContent;
  diagnoses: ExaminationDiagnosis[];
  prescriptions: ExaminationPrescription[];
}
