import type {
  ClinicalDocument,
  Condition,
  MedicationRequest,
} from "@/types/common";
import {
  clinicalDocuments as initialClinicalDocuments,
  conditions as initialConditions,
  prescriptions as initialPrescriptions,
} from "@/mock/data";

let prescriptions = [...initialPrescriptions];

export async function getClinicalDocuments(): Promise<ClinicalDocument[]> {
  return [...initialClinicalDocuments];
}

export async function getConditions(): Promise<Condition[]> {
  return [...initialConditions];
}

export async function getPrescriptions(): Promise<MedicationRequest[]> {
  return [...prescriptions];
}

export function addPrescription(
  prescription: MedicationRequest,
): MedicationRequest {
  prescriptions = [prescription, ...prescriptions];
  return prescription;
}
