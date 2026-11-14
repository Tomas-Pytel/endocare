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
import { getPatient } from "@/services/patient.service";
import { getPatientVitals } from "@/services/vitals.service";
import type { Encounter } from "@/types/encounter";
import type { Patient } from "@/types/patient";
import type { ObservationCode, VitalObservation } from "@/types/observation";
import type { LabOrder } from "@/types/lab-order";
import type { ClinicalDocument, PatientCondition, PatientMedicationRequest } from "@/types/clinical-document";

export interface PatientCardData {
  patient: Patient;
  encounters: Encounter[];
  conditions: PatientCondition[];
  prescriptions: PatientMedicationRequest[];
  documents: ClinicalDocument[];
  observations: VitalObservation[];
  labOrders: LabOrder[];
  observationCodes: ObservationCode[];
}

export async function getPatientCardData(
  patientId: number,
): Promise<PatientCardData> {
  const [
    patient,
    encounters,
    conditions,
    prescriptions,
    documents,
    vitals,
    labs,
    labOrders,
    observationCodes,
  ] = await Promise.all([
    getPatient(patientId),
    getPatientEncounters(patientId),
    getPatientConditions(patientId),
    getPatientMedicationRequests(patientId),
    getPatientDocuments(patientId),
    getPatientVitals(patientId),
    getPatientLabObservations(patientId),
    getPatientLabOrders(patientId),
    getObservationCodes(),
  ]);

  return {
    patient,
    encounters,
    conditions,
    prescriptions,
    documents,
    observations: [...vitals, ...labs],
    labOrders,
    observationCodes,
  };
}
