import {
  getPatientDocuments,
  getPatientMedicationRequests,
  getPatientConditions,
} from "@/services/clinical-document.service";
import { getPatientEncounters } from "@/services/encounter.service";
import {
  getObservationCodes,
  getPatientLabOrders,
} from "@/services/lab-order.service";
import { getPatientLabObservations } from "@/services/lab-result.service";
import { getDrugs, getICD10List } from "@/services/reference-data.service";
import { getPatientVitals } from "@/services/vitals.service";
import type {
  ClinicalDocument,
  Drug,
  Encounter,
  ICD10,
  LabOrder,
  ObservationCode,
  PatientCondition,
  PatientMedicationRequest,
  VitalObservation,
} from "@/types/common";

export interface PatientCardData {
  encounters: Encounter[];
  conditions: PatientCondition[];
  prescriptions: PatientMedicationRequest[];
  documents: ClinicalDocument[];
  observations: VitalObservation[];
  labOrders: LabOrder[];
  observationCodes: ObservationCode[];
  icd10List: ICD10[];
  drugs: Drug[];
}

export async function getPatientCardData(
  patientId: number,
): Promise<PatientCardData> {
  const [
    encounters,
    conditions,
    prescriptions,
    documents,
    vitals,
    labs,
    labOrders,
    observationCodes,
    icd10List,
    drugs,
  ] = await Promise.all([
    getPatientEncounters(patientId),
    getPatientConditions(patientId),
    getPatientMedicationRequests(patientId),
    getPatientDocuments(patientId),
    getPatientVitals(patientId),
    getPatientLabObservations(patientId),
    getPatientLabOrders(patientId),
    getObservationCodes(),
    getICD10List(),
    getDrugs(),
  ]);

  return {
    encounters,
    conditions,
    prescriptions,
    documents,
    observations: [...vitals, ...labs],
    labOrders,
    observationCodes,
    icd10List,
    drugs,
  };
}
