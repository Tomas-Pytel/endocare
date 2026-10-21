import type {
  ClinicalDocument,
  Condition,
  ExaminationDefaults,
  ExaminationDiagnosis,
  ExaminationPrescription,
  MedicationRequest,
} from "@/types/common";
import {
  clinicalDocuments as initialClinicalDocuments,
  conditions as initialConditions,
  prescriptions as initialPrescriptions,
  patients,
  activeExaminationDefaults,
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

export async function getExaminationDefaults(): Promise<ExaminationDefaults> {
  return {
    ...activeExaminationDefaults,
    content: {
      ...activeExaminationDefaults.content,
      usg: activeExaminationDefaults.content.usg
        ? { ...activeExaminationDefaults.content.usg }
        : undefined,
    },
    diagnoses: activeExaminationDefaults.diagnoses.map((item) => ({ ...item })),
    prescriptions: activeExaminationDefaults.prescriptions.map((item) => ({
      ...item,
    })),
  };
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
  diagnoses: ExaminationDiagnosis[];
  prescriptions: ExaminationPrescription[];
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
    diagnoses.some(
      (diagnosis) =>
        !icd10List.some((item) => item.id === diagnosis.icd10Id),
    ) ||
    new Set(diagnoses.map((diagnosis) => diagnosis.icd10Id)).size !==
      diagnoses.length
  ) {
    throw new Error("Vybraná diagnóza sa nenašla v číselníku MKCH-10.");
  }
  if (prescribedItems.some((item) => !drugs.some((drug) => drug.id === item.drugId))) {
    throw new Error("Vybraný liek sa nenašiel v číselníku ŠÚKL.");
  }
  if (
    diagnoses.filter((diagnosis) => diagnosis.role === "primary").length > 1 ||
    prescribedItems.some(
      (item) =>
        !Number.isInteger(item.packs) ||
        item.packs < 1 ||
        !item.dosageText.trim(),
    )
  ) {
    throw new Error("Skontrolujte hlavné diagnózy a údaje predpisu.");
  }

  const existingDocument = clinicalDocuments.find(
    (document) =>
      document.encounter_id === encounterId &&
      document.template_code === "ENDO_CHECKUP",
  );
  if (existingDocument?.status === "final") {
    throw new Error("Uzatvorenú zdravotnú dokumentáciu už nemožno upraviť.");
  }

  const now = new Date().toISOString();
  const fullContent: ClinicalDocument["content"] = {
    ...content,
    diagnoses,
    prescriptions: prescribedItems,
  };
  const savedDocument: ClinicalDocument = existingDocument
    ? {
        ...existingDocument,
        content: fullContent,
        status: isFinal ? "final" : "draft",
        signed_at: isFinal ? now : undefined,
        version: existingDocument.version + 1,
      }
    : {
        id: Math.max(...clinicalDocuments.map((item) => item.id), 0) + 1,
        patient_id: patientId,
        encounter_id: encounterId,
        author_id: currentUser.id,
        type_code: "11488-4",
        template_code: "ENDO_CHECKUP",
        title: "Endokrinologický kontrolný nález",
        status: isFinal ? "final" : "draft",
        content: fullContent,
        signed_at: isFinal ? now : undefined,
        version: 1,
        created_at: now,
      };

  clinicalDocuments = [
    savedDocument,
    ...clinicalDocuments.filter((item) => item.id !== savedDocument.id),
  ];

  let nextConditionId = Math.max(...conditions.map((item) => item.id), 0);
  const newConditions = diagnoses.flatMap((diagnosis) => {
    const conditionExists = conditions.some(
      (condition) =>
        condition.patient_id === patientId &&
        condition.icd10_id === diagnosis.icd10Id,
    );
    const icd10 = icd10List.find((item) => item.id === diagnosis.icd10Id);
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
        prescription.drug_id === item.drugId &&
        !usedPrescriptionIds.has(prescription.id),
    );
    const drug = drugs.find((candidate) => candidate.id === item.drugId);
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
        valid_from: now.slice(0, 10),
        created_at: now,
      }),
      drug,
      dosage_text: item.dosageText.trim(),
      packs: item.packs,
      is_chronic: item.isChronic,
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
    action: existingDocument ? "UPDATE" : "CREATE",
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
    type_code: "11488-4",
    template_code: "AMENDMENT",
    title: `Dodatok k nálezu #${previousDocument.title}`,
    status: "final",
    content: {
      anamnesis: previousDocument.content.anamnesis,
      objective: previousDocument.content.objective,
      evaluation: `${previousDocument.content.evaluation}\n\n[DODATOK ${new Date().toLocaleDateString("sk-SK")}]: ${normalizedNote}`,
      recommendations: previousDocument.content.recommendations,
    },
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
