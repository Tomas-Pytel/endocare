"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/common/confirm-modal";
import { ClinicalNotes } from "./clinical-notes";
import { Diagnoses } from "./diagnoses";
import { ExaminationHeader } from "./examination-header";
import { PatientSummary } from "./patient-summary";
import { DrugPrescription } from "./drug-prescription";
import { Ultrasound } from "./ultrasound";
import {
  finishExamination,
  getEncounterDocuments,
  getPatientConditions,
  getPatientMedicationRequests,
  saveClinicalDocumentDraft,
} from "@/services/clinical-document.service";
import { getPatient } from "@/services/patient.service";
import { getPatientVitals } from "@/services/vitals.service";
import { getPatientLabObservations } from "@/services/lab-result.service";
import { getObservationCodes } from "@/services/lab-order.service";
import { getDrugs, getICD10List } from "@/services/reference-data.service";
import { getEncountersForDay } from "@/services/encounter.service";
import { useSessionUser } from "@/components/common/auth-gate";
import { getLocalDateKey } from "@/utils/formatters";
import type {
  ClinicalDocument,
  ClinicalDocumentPrescription,
  Drug,
  Encounter,
  ICD10,
  ObservationCode,
  Patient,
  PatientCondition,
  PatientMedicationRequest,
  SaveClinicalDocumentRequest,
  VitalObservation,
} from "@/types/common";

type ActiveExaminationData = {
  encounter: Encounter;
  patient: Patient;
  existingDoc?: ClinicalDocument;
  icd10List: ICD10[];
  drugsList: Drug[];
  conditions: PatientCondition[];
  prescriptions: PatientMedicationRequest[];
  vitals: VitalObservation[];
  labs: VitalObservation[];
  observationCodes: ObservationCode[];
};

type ActiveExaminationLoadResult =
  | { data: ActiveExaminationData }
  | { message: string };

type ActiveExaminationLoadState =
  | {
      key: string;
      status: "loaded";
      result: ActiveExaminationLoadResult;
    }
  | { key: string; status: "error"; message: string };

async function getActiveExaminationData(
  requestedEncounterId: number | null,
  doctorId: number,
): Promise<ActiveExaminationLoadResult> {
  const encounters = await getEncountersForDay(getLocalDateKey(), doctorId);
  const encounter =
    requestedEncounterId === null
      ? encounters.find((item) => item.status === "in_progress")
      : encounters.find((item) => item.id === requestedEncounterId);

  if (requestedEncounterId !== null && !encounter) {
    return {
      message:
        "Návšteva sa medzi vašimi dnešnými návštevami nenašla. Začnite vyšetrenie z čakárne.",
    };
  }
  if (!encounter) {
    return { message: "Začnite vyšetrenie z čakárne." };
  }
  if (encounter.status === "arrived") {
    return { message: "Vyšetrenie ešte nebolo začaté. Začnite ho z čakárne." };
  }
  if (encounter.status === "cancelled") {
    return { message: "Návšteva bola zrušená." };
  }

  const [
    patient,
    documents,
    conditions,
    prescriptions,
    icd10List,
    drugsList,
    observationCodes,
    vitals,
    labs,
  ] = await Promise.all([
    getPatient(encounter.patient_id),
    getEncounterDocuments(encounter.id),
    getPatientConditions(encounter.patient_id),
    getPatientMedicationRequests(encounter.patient_id),
    getICD10List(),
    getDrugs(),
    getObservationCodes(),
    getPatientVitals(encounter.patient_id),
    getPatientLabObservations(encounter.patient_id),
  ]);
  const existingDoc = documents.reduce<ClinicalDocument | undefined>(
    (latest, document) =>
      latest === undefined || document.version > latest.version
        ? document
        : latest,
    undefined,
  );

  return {
    data: {
      encounter,
      patient,
      existingDoc,
      icd10List,
      drugsList,
      conditions,
      prescriptions,
      observationCodes,
      vitals,
      labs,
    },
  };
}

type ActiveExaminationFormProps = {
  doctorName: string;
  patient: Patient;
  encounter: Encounter;
  existingDoc: ClinicalDocument | undefined;
  isLocked: boolean;
  icd10List: ICD10[];
  drugsList: Drug[];
  conditions: PatientCondition[];
  vitals: VitalObservation[];
  labs: VitalObservation[];
  observationCodes: ObservationCode[];
  onRefresh: () => Promise<void>;
  onOpenPatientCard: () => void;
};

const ActiveExaminationForm = ({
  doctorName,
  patient,
  encounter,
  existingDoc,
  isLocked,
  icd10List,
  drugsList,
  conditions,
  vitals,
  labs,
  observationCodes,
  onRefresh,
  onOpenPatientCard,
}: ActiveExaminationFormProps) => {
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [anamnesis, setAnamnesis] = useState(
    () => existingDoc?.content.anamnesis ?? "",
  );
  const [objective, setObjective] = useState(
    () => existingDoc?.content.objective ?? "",
  );
  const [evaluation, setEvaluation] = useState(
    () => existingDoc?.content.evaluation ?? "",
  );
  const [recommendations, setRecommendations] = useState(
    () => existingDoc?.content.recommendations ?? "",
  );
  const [activeDiagnoses, setActiveDiagnoses] = useState<number[]>(() => {
    if (existingDoc) {
      return existingDoc.icd10_ids;
    }

    return conditions
      .filter(
        (condition) =>
          condition.clinical_status === "active",
      )
      .map((condition) => condition.icd10_id);
  });
  const [diagSearch, setDiagSearch] = useState("");
  const [rightLobeVol, setRightLobeVol] = useState(
    () => existingDoc?.content.usg?.right_lobe_vol_ml?.toString() ?? "",
  );
  const [leftLobeVol, setLeftLobeVol] = useState(
    () => existingDoc?.content.usg?.left_lobe_vol_ml?.toString() ?? "",
  );
  const [tirads, setTirads] = useState<number | null>(
    () => existingDoc?.content.usg?.tirads ?? null,
  );
  const [usgFindings, setUsgFindings] = useState(
    () => existingDoc?.content.usg?.findings ?? "",
  );
  const [prescriptionsList, setPrescriptionsList] = useState<
    ClinicalDocumentPrescription[]
  >(() => {
    if (existingDoc) {
      return existingDoc.prescriptions;
    }

    return [];
  });
  const [drugSearch, setDrugSearch] = useState("");

  const handleAddDiagnosis = (icd10Id: number) => {
    if (!activeDiagnoses.includes(icd10Id)) {
      setActiveDiagnoses([...activeDiagnoses, icd10Id]);
    }
    setDiagSearch("");
  };

  const handleRemoveDiagnosis = (icd10Id: number) => {
    setActiveDiagnoses(
      activeDiagnoses.filter((diagnosis) => diagnosis !== icd10Id),
    );
  };

  const handleAddPrescription = (drugId: number) => {
    setPrescriptionsList([
      ...prescriptionsList,
      {
        drug_id: drugId,
        dosage_text: "1 tbl ráno nalačno",
        packs: 1,
        is_chronic: true,
        previous_request_id: null,
      },
    ]);
    setDrugSearch("");
  };

  const createDocumentContent = () => {
    const usg = {
      right_lobe_vol_ml:
        rightLobeVol === "" ? null : Number.parseFloat(rightLobeVol),
      left_lobe_vol_ml:
        leftLobeVol === "" ? null : Number.parseFloat(leftLobeVol),
      tirads,
      findings: usgFindings.trim() || null,
    };

    return {
      anamnesis: anamnesis.trim() || null,
      objective: objective.trim() || null,
      evaluation: evaluation.trim() || null,
      recommendations: recommendations.trim() || null,
      usg: Object.values(usg).every((value) => value === null) ? null : usg,
    };
  };

  const createSaveRequest = (): SaveClinicalDocumentRequest => ({
    content: createDocumentContent(),
    icd10_ids: activeDiagnoses,
    prescriptions: prescriptionsList,
  });

  const handleSaveDraft = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await saveClinicalDocumentDraft(encounter.id, createSaveRequest());
      toast.success("Koncept vyšetrenia bol uložený.");
      await onRefresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Koncept vyšetrenia sa nepodarilo uložiť.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmClose = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await finishExamination(encounter.id, createSaveRequest());
      setCloseModalOpen(false);
      toast.success("Vyšetrenie bolo úspešne uzavreté.");
      await onRefresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Vyšetrenie sa nepodarilo uzavrieť.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <ExaminationHeader
        doctorName={doctorName}
        encounter={encounter}
        existingDoc={existingDoc}
        isLocked={isLocked}
        isSaving={isSaving}
        onSaveDraft={handleSaveDraft}
        onClose={() => setCloseModalOpen(true)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <aside className="lg:col-span-1 space-y-4">
          <PatientSummary
            patient={patient}
            encounter={encounter}
            vitals={vitals}
            labs={labs}
            observationCodes={observationCodes}
            onOpenPatientCard={onOpenPatientCard}
          />
        </aside>

        <div className="lg:col-span-3 space-y-5">
          <ClinicalNotes
            isLocked={isLocked}
            anamnesis={anamnesis}
            objective={objective}
            evaluation={evaluation}
            recommendations={recommendations}
            onAnamnesisChange={setAnamnesis}
            onObjectiveChange={setObjective}
            onEvaluationChange={setEvaluation}
            onRecommendationsChange={setRecommendations}
          />
          <Diagnoses
            isLocked={isLocked}
            icd10List={icd10List}
            diagnoses={activeDiagnoses}
            search={diagSearch}
            onSearchChange={setDiagSearch}
            onAdd={handleAddDiagnosis}
            onRemove={handleRemoveDiagnosis}
          />
          <Ultrasound
            isLocked={isLocked}
            rightLobeVol={rightLobeVol}
            leftLobeVol={leftLobeVol}
            tirads={tirads}
            findings={usgFindings}
            onRightLobeVolChange={setRightLobeVol}
            onLeftLobeVolChange={setLeftLobeVol}
            onTiradsChange={setTirads}
            onFindingsChange={setUsgFindings}
          />
          <DrugPrescription
            isLocked={isLocked}
            drugs={drugsList}
            prescriptions={prescriptionsList}
            search={drugSearch}
            onSearchChange={setDrugSearch}
            onAdd={handleAddPrescription}
            onRemove={(index) =>
              setPrescriptionsList((current) =>
                current.filter((_, currentIndex) => currentIndex !== index),
              )
            }
            onDosageChange={(index, value) =>
              setPrescriptionsList((current) =>
                current.map((prescription, currentIndex) =>
                  currentIndex === index
                    ? { ...prescription, dosage_text: value }
                    : prescription,
                ),
              )
            }
            onPacksChange={(index, value) =>
              setPrescriptionsList((current) =>
                current.map((prescription, currentIndex) =>
                  currentIndex === index
                    ? { ...prescription, packs: value }
                    : prescription,
                ),
              )
            }
          />
        </div>
      </div>

      <ConfirmModal
        isOpen={closeModalOpen}
        title="Uzavretie vyšetrenia"
        message="Po uzavretí už záznam nebude možné upraviť (len dodatkom). Vyšetrenie sa uzamkne a pacient opustí čakáreň. Naozaj si želáte vyšetrenie uzavrieť?"
        confirmLabel="Áno, uzavrieť vyšetrenie"
        cancelLabel="Ešte upraviť"
        isDestructive={false}
        isBusy={isSaving}
        onConfirm={handleConfirmClose}
        onCancel={() => setCloseModalOpen(false)}
      />
    </div>
  );
};

export const ActiveExamination = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionUser = useSessionUser();
  const encounterIdParam = searchParams.get("encounter_id");
  const parsedEncounterId =
    encounterIdParam === null ? null : Number(encounterIdParam);
  const requestedEncounterId =
    parsedEncounterId !== null &&
    Number.isSafeInteger(parsedEncounterId) &&
    parsedEncounterId > 0
      ? parsedEncounterId
      : null;
  const [loadState, setLoadState] =
    useState<ActiveExaminationLoadState | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const loadKey = `${requestedEncounterId ?? "none"}:${sessionUser.id}:${loadAttempt}`;

  useEffect(() => {
    let isActive = true;
    void getActiveExaminationData(
      requestedEncounterId,
      Number(sessionUser.id),
    )
      .then((result) => {
        if (!isActive) return;
        setLoadState({ key: loadKey, status: "loaded", result });
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadState({
          key: loadKey,
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : "Údaje vyšetrenia sa nepodarilo načítať.",
        });
      });

    return () => {
      isActive = false;
    };
  }, [loadAttempt, loadKey, requestedEncounterId, sessionUser.id]);

  const refreshData = async () => {
    const result = await getActiveExaminationData(
      requestedEncounterId,
      Number(sessionUser.id),
    );
    setLoadState({ key: loadKey, status: "loaded", result });
  };

  const refreshAfterMutation = async () => {
    try {
      await refreshData();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? `Zmena bola uložená, ale údaje sa nepodarilo obnoviť: ${error.message}`
          : "Zmena bola uložená, ale údaje sa nepodarilo obnoviť.",
      );
    }
  };

  const currentLoadState =
    loadState?.key === loadKey ? loadState : null;
  if (!currentLoadState) {
    return <p className="text-sm text-muted">Načítavam vyšetrenie...</p>;
  }

  if (currentLoadState.status === "error") {
    return (
      <div className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        <p>{currentLoadState.message}</p>
        <button
          type="button"
          onClick={() => {
            setLoadAttempt((attempt) => attempt + 1);
          }}
          className="rounded border border-red-300 px-3 py-1.5 font-medium hover:bg-red-100"
        >
          Skúsiť znova
        </button>
      </div>
    );
  }

  const { result } = currentLoadState;
  if ("message" in result) {
    return (
      <p className="rounded-lg border border-border bg-white p-4 text-sm text-muted">
        {result.message}
      </p>
    );
  }

  const { data } = result;

  const isLocked =
    data.existingDoc?.status === "final" ||
    data.encounter.status === "finished";
  const formKey = `${data.patient.id}-${data.encounter.id}-${data.existingDoc?.id ?? "draft"}-${data.existingDoc?.version ?? 0}`;

  return (
    <ActiveExaminationForm
      key={formKey}
      doctorName={sessionUser.name}
      patient={data.patient}
      encounter={data.encounter}
      existingDoc={data.existingDoc}
      isLocked={isLocked}
      icd10List={data.icd10List}
      drugsList={data.drugsList}
      conditions={data.conditions}
      vitals={data.vitals}
      labs={data.labs}
      observationCodes={data.observationCodes}
      onRefresh={refreshAfterMutation}
      onOpenPatientCard={() => router.push("/pacient-karta")}
    />
  );
};
