import type {
  ClinicalDocument,
  ClinicalDocumentPrescription,
  Condition,
  MedicationRequest,
  PatientCondition,
  PatientMedicationRequest,
  SaveClinicalDocumentRequest,
} from "@/types/common";
import { apiGet, apiSend, handleWrite } from "@/lib/api";
import {
  clinicalDocuments as initialClinicalDocuments,
  conditions as initialConditions,
  prescriptions as initialPrescriptions,
  patients,
} from "@/mock/data";
import { addAuditLog } from "@/services/audit-log.service";
import { finishEncounter, getEncounters } from "@/services/encounter.service";
import { getCurrentUser } from "@/services/user.service";
import { getDrugs, getICD10List } from "@/services/reference-data.service";

let clinicalDocuments = [...initialClinicalDocuments];
let conditions = [...initialConditions];
let prescriptions = [...initialPrescriptions];

export async function getClinicalDocuments(): Promise<ClinicalDocument[]> {
  return [...clinicalDocuments];
}

export async function getConditions(): Promise<Condition[]> {
  return [...conditions];
}

export async function getPrescriptions(): Promise<MedicationRequest[]> {
  return [...prescriptions];
}

export function getEncounterDocuments(
  encounterId: number,
): Promise<ClinicalDocument[]> {
  const query = new URLSearchParams({ encounter_id: String(encounterId) });
  return apiGet<ClinicalDocument[]>(
    `/api/v1/clinical-documents?${query.toString()}`,
  );
}

export function saveClinicalDocumentDraft(
  encounterId: number,
  data: SaveClinicalDocumentRequest,
): Promise<ClinicalDocument> {
  return handleWrite(
    apiSend<ClinicalDocument>(
      "PUT",
      `/api/v1/encounters/${encounterId}/clinical-document`,
      data,
    ),
    {
      400: "Skontrolujte údaje vyšetrenia.",
      404: "Návšteva sa nenašla.",
      409: "Vyšetrenie už nie je aktívne alebo je uzavreté.",
    },
  );
}

export function finishExamination(
  encounterId: number,
  data: SaveClinicalDocumentRequest,
): Promise<ClinicalDocument> {
  return handleWrite(
    apiSend<ClinicalDocument>(
      "POST",
      `/api/v1/encounters/${encounterId}/finish`,
      data,
    ),
    {
      400: "Skontrolujte údaje vyšetrenia.",
      404: "Návšteva sa nenašla.",
      409: "Vyšetrenie už nie je aktívne alebo je uzavreté.",
    },
  );
}

export function addClinicalDocumentAmendment(
  documentId: number,
  note: string,
): Promise<ClinicalDocument> {
  return handleWrite(
    apiSend<ClinicalDocument>(
      "POST",
      `/api/v1/clinical-documents/${documentId}/amendments`,
      { note },
    ),
    {
      400: "Zadajte text dodatku.",
      404: "Dokument sa nenašiel.",
      409: "Dodatok možno pridať len k najnovšej uzavretej verzii.",
    },
  );
}

export function getPatientConditions(
  patientId: number,
): Promise<PatientCondition[]> {
  return apiGet<PatientCondition[]>(
    `/api/v1/patients/${patientId}/conditions`,
  );
}

export function getPatientMedicationRequests(
  patientId: number,
): Promise<PatientMedicationRequest[]> {
  return apiGet<PatientMedicationRequest[]>(
    `/api/v1/patients/${patientId}/medication-requests`,
  );
}

export function addPrescription(
  prescription: MedicationRequest,
): MedicationRequest {
  prescriptions = [prescription, ...prescriptions];
  return prescription;
}

export interface SaveClinicalDocumentInput {
  encounterId: number;
  patientId: number;
  content: ClinicalDocument["content"];
  diagnoses: number[];
  prescriptions: ClinicalDocumentPrescription[];
  isFinal: boolean;
}

export async function saveClinicalDocument({
  encounterId,
  patientId,
  content,
  diagnoses,
  prescriptions: prescribedItems,
  isFinal,
}: SaveClinicalDocumentInput): Promise<ClinicalDocument> {
  const [encounters, currentUser, icd10List, drugs] = await Promise.all([
    getEncounters(),
    getCurrentUser(),
    getICD10List(),
    getDrugs(),
  ]);
  const patient = patients.find((item) => item.id === patientId);
  if (!patient) {
    throw new Error("Pacient sa nenašiel.");
  }

  const encounter = encounters.find(
    (item) =>
      item.id === encounterId &&
      item.patient_id === patientId &&
      (item.status === "arrived" || item.status === "in_progress"),
  );
  if (!encounter) {
    throw new Error("Pacient nemá aktívnu návštevu.");
  }

  if (
    diagnoses.some((icd10Id) => !icd10List.some((item) => item.id === icd10Id)) ||
    new Set(diagnoses).size !== diagnoses.length
  ) {
    throw new Error("Vybraná diagnóza sa nenašla v číselníku MKCH-10.");
  }
  if (
    prescribedItems.some(
      (item) => !drugs.some((drug) => drug.id === item.drug_id),
    )
  ) {
    throw new Error("Vybraný liek sa nenašiel v číselníku ŠÚKL.");
  }
  if (
    prescribedItems.some(
      (item) =>
        !Number.isInteger(item.packs) ||
        item.packs < 1 ||
        !item.dosage_text.trim(),
    )
  ) {
    throw new Error("Skontrolujte údaje predpisu.");
  }

  const latestDocument = clinicalDocuments
    .filter((document) => document.encounter_id === encounterId)
    .sort(
      (first, second) =>
        new Date(second.created_at).getTime() -
        new Date(first.created_at).getTime(),
    )[0];
  if (latestDocument?.status === "final") {
    throw new Error("Uzatvorenú zdravotnú dokumentáciu už nemožno upraviť.");
  }

  const now = new Date().toISOString();
  const fullContent: ClinicalDocument["content"] = {
    ...content,
  };
  const savedDocument: ClinicalDocument = latestDocument
    ? {
        ...latestDocument,
        content: fullContent,
        icd10_ids: diagnoses,
        prescriptions: prescribedItems,
        status: isFinal ? "final" : "draft",
        signed_at: isFinal ? now : null,
        version: latestDocument.version + 1,
      }
    : {
        id: Math.max(...clinicalDocuments.map((item) => item.id), 0) + 1,
        patient_id: patientId,
        encounter_id: encounterId,
        author_id: currentUser.id,
        previous_id: null,
        status: isFinal ? "final" : "draft",
        content: fullContent,
        icd10_ids: diagnoses,
        prescriptions: prescribedItems,
        signed_at: isFinal ? now : null,
        version: 1,
        created_at: now,
      };

  clinicalDocuments = [
    savedDocument,
    ...clinicalDocuments.filter((item) => item.id !== savedDocument.id),
  ];

  let nextConditionId = Math.max(...conditions.map((item) => item.id), 0);
  const newConditions = diagnoses.flatMap((icd10Id) => {
    const conditionExists = conditions.some(
      (condition) =>
        condition.patient_id === patientId &&
        condition.icd10_id === icd10Id,
    );
    const icd10 = icd10List.find((item) => item.id === icd10Id);
    if (conditionExists || !icd10) return [];

    const condition: Condition = {
      id: ++nextConditionId,
      patient_id: patientId,
      icd10_id: icd10.id,
      icd10,
      clinical_status: "active",
      onset_date: now.slice(0, 10),
      recorded_by_id: currentUser.id,
      recorded_at: now,
    };
    return [condition];
  });
  conditions = [...conditions, ...newConditions];

  const previousEncounterPrescriptions = prescriptions.filter(
    (item) => item.encounter_id === encounterId,
  );
  let nextPrescriptionId = Math.max(...prescriptions.map((item) => item.id), 0);
  const usedPrescriptionIds = new Set<number>();
  const savedPrescriptions = prescribedItems.map((item) => {
    const existingPrescription = previousEncounterPrescriptions.find(
      (prescription) =>
        prescription.drug_id === item.drug_id &&
        !usedPrescriptionIds.has(prescription.id),
    );
    const drug = drugs.find((candidate) => candidate.id === item.drug_id);
    if (!drug) {
      throw new Error("Vybraný liek sa nenašiel v číselníku ŠÚKL.");
    }

    if (existingPrescription) {
      usedPrescriptionIds.add(existingPrescription.id);
    }

    return {
      ...(existingPrescription ?? {
        id: ++nextPrescriptionId,
        patient_id: patientId,
        encounter_id: encounterId,
        prescriber_id: currentUser.id,
        drug_id: drug.id,
        drug,
        status: "active" as const,
        created_at: now,
      }),
      drug,
      previous_request_id: item.previous_request_id ?? undefined,
      dosage_text: item.dosage_text.trim(),
      packs: item.packs,
      is_chronic: item.is_chronic,
    };
  });
  prescriptions = [
    ...savedPrescriptions,
    ...prescriptions.filter((item) => item.encounter_id !== encounterId),
  ];

  await addAuditLog({
    actor_user_id: currentUser.id,
    actor_name: `${currentUser.given_name} ${currentUser.family_name}`,
    actor_role: currentUser.role,
    action: latestDocument ? "UPDATE" : "CREATE",
    outcome: "SUCCESS",
    resource_type: "ClinicalDocument",
    patient_id: patientId,
    patient_name: `${patient.given_name} ${patient.family_name}`,
    detail: { encounterId, status: isFinal ? "final" : "draft" },
  });

  if (isFinal) {
    await finishEncounter(encounterId);
  }

  return savedDocument;
}

export async function createAmendmentDocument(
  encounterId: number,
  patientId: number,
  previousDocumentId: number,
  note: string,
): Promise<ClinicalDocument> {
  const normalizedNote = note.trim();
  if (!normalizedNote) {
    throw new Error("Text dodatku je povinný.");
  }
  const previousDocument = clinicalDocuments.find(
    (document) =>
      document.id === previousDocumentId &&
      document.encounter_id === encounterId &&
      document.patient_id === patientId &&
      document.status === "final",
  );
  if (!previousDocument) {
    throw new Error("Pôvodný uzatvorený nález sa nenašiel.");
  }
  const patient = patients.find((item) => item.id === patientId);
  if (!patient) {
    throw new Error("Pacient sa nenašiel.");
  }

  const currentUser = await getCurrentUser();
  const now = new Date().toISOString();
  const amendmentDocument: ClinicalDocument = {
    id: Math.max(...clinicalDocuments.map((item) => item.id), 0) + 1,
    patient_id: patientId,
    encounter_id: encounterId,
    author_id: currentUser.id,
    previous_id: previousDocumentId,
    status: "final",
    content: {
      ...previousDocument.content,
      evaluation: previousDocument.content.evaluation
        ? `${previousDocument.content.evaluation}\n\n[DODATOK ${new Date().toLocaleDateString("sk-SK")}]: ${normalizedNote}`
        : `[DODATOK ${new Date().toLocaleDateString("sk-SK")}]: ${normalizedNote}`,
    },
    icd10_ids: [...previousDocument.icd10_ids],
    prescriptions: [...previousDocument.prescriptions],
    signed_at: now,
    version: previousDocument.version + 1,
    created_at: now,
  };

  await addAuditLog({
    actor_user_id: currentUser.id,
    actor_name: `${currentUser.given_name} ${currentUser.family_name}`,
    actor_role: currentUser.role,
    action: "CREATE",
    outcome: "SUCCESS",
    resource_type: "ClinicalDocument",
    patient_id: patientId,
    patient_name: `${patient.given_name} ${patient.family_name}`,
    detail: { amendmentFor: previousDocumentId },
  });
  clinicalDocuments = [amendmentDocument, ...clinicalDocuments];
  return amendmentDocument;
}
