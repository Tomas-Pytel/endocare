import { addAuditLog } from "@/services/audit-log.service";
import {
  addPrescription,
  getClinicalDocuments,
  getConditions,
  getPrescriptions,
} from "@/services/clinical-document.service";
import { getEncounters } from "@/services/encounter.service";
import { getLabOrders, getObservationCodes } from "@/services/lab-order.service";
import {
  getLabObservations,
  getReferenceRanges,
} from "@/services/lab-result.service";
import { getPatients } from "@/services/patient.service";
import { getVitalObservations } from "@/services/vitals.service";
import { getCurrentUser } from "@/services/user.service";
import type {
  AppUser,
  ClinicalDocument,
  Condition,
  Encounter,
  LabOrder,
  MedicationRequest,
  Observation,
  ObservationCode,
  Patient,
  ReferenceRange,
} from "@/types/common";

export interface PatientCardData {
  currentUser: AppUser;
  patients: Patient[];
  encounters: Encounter[];
  observations: Observation[];
  labOrders: LabOrder[];
  conditions: Condition[];
  prescriptions: MedicationRequest[];
  clinicalDocuments: ClinicalDocument[];
  observationCodes: ObservationCode[];
  referenceRanges: ReferenceRange[];
}

export async function getPatientCardData(): Promise<PatientCardData> {
  const [
    currentUser,
    patients,
    encounters,
    vitalObservations,
    labObservations,
    labOrders,
    conditions,
    prescriptions,
    clinicalDocuments,
    observationCodes,
    referenceRanges,
  ] = await Promise.all([
    getCurrentUser(),
    getPatients(),
    getEncounters(),
    getVitalObservations(),
    getLabObservations(),
    getLabOrders(),
    getConditions(),
    getPrescriptions(),
    getClinicalDocuments(),
    getObservationCodes(),
    getReferenceRanges(),
  ]);

  return {
    currentUser,
    patients,
    encounters,
    observations: [...vitalObservations, ...labObservations],
    labOrders,
    conditions,
    prescriptions,
    clinicalDocuments,
    observationCodes,
    referenceRanges,
  };
}

export async function repeatPatientPrescription(
  patientId: number,
  encounterId: number,
): Promise<MedicationRequest> {
  const [patients, encounters, prescriptions, currentUser] = await Promise.all([
    getPatients(),
    getEncounters(),
    getPrescriptions(),
    getCurrentUser(),
  ]);
  const patient = patients.find((item) => item.id === patientId);
  if (!patient) {
    throw new Error("Pacient sa nenašiel.");
  }

  const encounter = encounters.find(
    (item) => item.id === encounterId && item.patient_id === patientId,
  );
  if (!encounter) {
    throw new Error("Návšteva pacienta sa nenašla.");
  }

  const patientPrescriptions = prescriptions.filter(
    (item) => item.patient_id === patientId,
  );
  const sourcePrescription =
    patientPrescriptions.find(
      (item) => item.status === "active" && item.is_chronic,
    ) ??
    patientPrescriptions.find((item) => item.status === "active") ??
    patientPrescriptions[0] ??
    prescriptions[0];

  if (!sourcePrescription) {
    throw new Error("Pacient nemá predpis, ktorý možno zopakovať.");
  }

  const now = new Date().toISOString();
  const repeatedPrescription: MedicationRequest = {
    id: Math.max(...prescriptions.map((item) => item.id), 0) + 1,
    patient_id: patientId,
    encounter_id: encounter.id,
    prescriber_id: currentUser.id,
    drug_id: sourcePrescription.drug_id,
    drug: sourcePrescription.drug,
    previous_request_id: sourcePrescription.id,
    status: "active",
    is_chronic: true,
    dosage_text: sourcePrescription.dosage_text,
    packs: sourcePrescription.packs || 2,
    valid_from: now.slice(0, 10),
    created_at: now,
  };

  await addAuditLog({
    actor_user_id: currentUser.id,
    actor_name: `${currentUser.given_name} ${currentUser.family_name}`,
    actor_role: currentUser.role,
    action: "CREATE",
    outcome: "SUCCESS",
    resource_type: "MedicationRequest",
    patient_id: patientId,
    patient_name: `${patient.given_name} ${patient.family_name}`,
    detail: {
      repeatedFrom: sourcePrescription.id,
      drugName: sourcePrescription.drug.name,
    },
  });

  return addPrescription(repeatedPrescription);
}
