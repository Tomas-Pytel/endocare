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

export type ConsentScope =
  | "treatment"
  | "data_processing"
  | "ezdravie_share"
  | "research";

export interface PatientConsent {
  scope: ConsentScope;
  granted_at: string;
}

export interface PatientAddress {
  street: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
}

export interface Patient {
  id: number;
  birth_number: string | null;
  given_name: string;
  family_name: string;
  birth_date: string;
  sex: "male" | "female" | "other" | "unknown";
  insurer_code: InsurerCode | null;
  phone: string | null;
  email: string | null;
  address: PatientAddress | null;
  consents: PatientConsent[];
  active: boolean;
  created_at: string;
}

export interface AppUser {
  id: number;
  role: RoleCode;
  email: string;
  given_name: string;
  family_name: string;
  license_number: string | null;
  specialty: string | null;
  status: "active" | "disabled";
  last_login_at: string | null;
}

export interface Doctor {
  id: number;
  given_name: string;
  family_name: string;
  specialty: string | null;
}

export type EncounterClass = "consultation" | "blood_draw";

export interface Encounter {
  id: number;
  patient_id: number;
  appointment_id: number | null;
  doctor_id: number | null;
  nurse_id: number | null;
  class: EncounterClass;
  status: EncounterStatus;
  arrived_at: string;
  started_at: string | null;
  reason: string | null;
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

export type LabOrderStatus = "active" | "completed";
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
  specimen_barcode: string | null;
  collected_at: string | null;
  collected_by_id: number | null;
  code_ids: number[];
}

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

export interface ClinicalDocumentUsg {
  right_lobe_vol_ml: number | null;
  left_lobe_vol_ml: number | null;
  tirads: number | null;
  findings: string | null;
}

export interface ClinicalDocumentContent {
  anamnesis: string | null;
  objective: string | null;
  evaluation: string | null;
  recommendations: string | null;
  usg: ClinicalDocumentUsg | null;
}

export interface ClinicalDocumentPrescription {
  drug_id: number;
  dosage_text: string;
  packs: number;
  is_chronic: boolean;
  previous_request_id: number | null;
}

export interface ClinicalDocument {
  id: number;
  patient_id: number;
  encounter_id: number;
  author_id: number;
  previous_id: number | null;
  status: "draft" | "final";
  content: ClinicalDocumentContent;
  icd10_ids: number[];
  prescriptions: ClinicalDocumentPrescription[];
  signed_at: string | null;
  version: number;
  created_at: string;
}

export interface SaveClinicalDocumentRequest {
  content: ClinicalDocumentContent;
  icd10_ids: number[];
  prescriptions: ClinicalDocumentPrescription[];
}

export interface PatientCondition {
  id: number;
  patient_id: number;
  icd10_id: number;
  clinical_status: "active" | "resolved";
  onset_date: string | null;
  note: string | null;
  recorded_by_id: number;
  recorded_at: string;
}

export interface PatientMedicationRequest {
  id: number;
  patient_id: number;
  encounter_id: number;
  prescriber_id: number;
  drug_id: number;
  previous_request_id: number | null;
  status: "active" | "stopped" | "completed" | "entered_in_error";
  dosage_text: string;
  packs: number;
  is_chronic: boolean;
  created_at: string;
}

export interface Condition {
  id: number;
  patient_id: number;
  icd10_id: number;
  icd10: ICD10;
  clinical_status: "active" | "resolved";
  onset_date?: string;
  recorded_by_id: number;
  recorded_at: string;
  note?: string;
}

export interface ICD10 {
  id: number;
  code: string;
  display_sk: string;
}

export interface MedicationRequest {
  id: number;
  patient_id: number;
  encounter_id: number;
  prescriber_id: number;
  drug_id: number;
  drug: Drug;
  previous_request_id?: number;
  status: "active" | "stopped" | "completed" | "entered_in_error";
  is_chronic: boolean;
  dosage_text: string;
  packs: number;
  created_at: string;
}

export interface Observation {
  id: number;
  patient_id: number;
  code_id: number;
  encounter_id?: number;
  lab_order_id: number | null;
  performer_id?: number;
  value_num: number;
  effective_at: string; // ISO
  issued_at: string;
  status: "preliminary" | "final" | "corrected" | "entered_in_error";
  interpretation?: ObservationInterpretation;
  ref_low?: number;
  ref_high?: number;
}

export interface Drug {
  id: number;
  sukl_code: string;
  name: string;
  atc_code: string;
  active_substance: string | null;
  strength: string | null;
}
