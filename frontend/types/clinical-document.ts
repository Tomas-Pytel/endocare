import type { PatientSummary } from "@/types/patient";
import type { Drug, ICD10 } from "@/types/reference-data";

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

export interface ClinicalDocumentPrescriptionResponse extends ClinicalDocumentPrescription {
  drug: Drug;
}

export interface ClinicalDocument {
  id: number;
  patient_id: number;
  patient: PatientSummary;
  encounter_id: number;
  author_id: number;
  author_name: string;
  previous_id: number | null;
  status: "draft" | "final";
  content: ClinicalDocumentContent;
  icd10_ids: number[];
  diagnoses: ICD10[];
  prescriptions: ClinicalDocumentPrescriptionResponse[];
  signed_at: string | null;
  version: number;
  created_at: string;
}

export interface ClinicalDocumentListResponse {
  items: ClinicalDocument[];
  total_count: number;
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
  icd10: ICD10;
  clinical_status: "active" | "resolved";
  onset_date: string | null;
  note: string | null;
  recorded_by_id: number;
  recorded_at: string;
  resolved_at: string | null;
}

export interface PatientMedicationRequest {
  id: number;
  patient_id: number;
  encounter_id: number;
  prescriber_id: number;
  drug_id: number;
  drug: Drug;
  previous_request_id: number | null;
  status: "active" | "stopped" | "completed" | "entered_in_error";
  dosage_text: string;
  packs: number;
  is_chronic: boolean;
  created_at: string;
}
