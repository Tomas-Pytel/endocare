"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/common/confirm-modal";
import { AmendmentModal } from "./amendment-modal";
import { ClinicalNotes } from "./clinical-notes";
import { Diagnoses } from "./diagnoses";
import { ExaminationHeader } from "./examination-header";
import { PatientSummary } from "./patient-summary";
import { DrugPrescription } from "./drug-prescription";
import { Ultrasound } from "./ultrasound";
import {
  createAmendmentDocument as createAmendmentDocumentService,
  saveClinicalDocument as saveClinicalDocumentService,
  type SaveClinicalDocumentInput,
} from "@/services/clinical-document.service";
import {
  getPatientCardData,
  repeatPatientPrescription,
  type PatientCardData,
} from "@/services/patient-card.service";
import { getDrugs, getICD10List } from "@/services/reference-data.service";
import type {
  AppUser,
  ClinicalDocument,
  ClinicalDocumentPrescription,
  Condition,
  Drug,
  Encounter,
  ICD10,
  MedicationRequest,
  Observation,
  ObservationCode,
  Patient,
} from "@/types/common";

type ActiveExaminationData = PatientCardData & {
  icd10List: ICD10[];
  drugsList: Drug[];
};

async function getActiveExaminationData(): Promise<ActiveExaminationData> {
  const [patientCardData, icd10List, drugsList] = await Promise.all([
    getPatientCardData(),
    getICD10List(),
    getDrugs(),
  ]);
  return { ...patientCardData, icd10List, drugsList };
}

function getPreferredEncounter(
  data: ActiveExaminationData,
): Encounter | undefined {
  return data.encounters
    .filter(
      (item) => item.status === "arrived" || item.status === "in_progress",
    )
    .sort(
      (first, second) =>
        Number(second.status === "in_progress") -
          Number(first.status === "in_progress") ||
        Number(second.doctor_id === data.currentUser.id) -
          Number(first.doctor_id === data.currentUser.id),
    )[0];
}

type ActiveExaminationFormProps = {
  currentUser: AppUser;
  patient: Patient | undefined;
  encounter: Encounter | undefined;
  existingDoc: ClinicalDocument | undefined;
  isLocked: boolean;
  icd10List: ICD10[];
  drugsList: Drug[];
  conditions: Condition[];
  prescriptions: MedicationRequest[];
  observations: Observation[];
  observationCodes: ObservationCode[];
  saveClinicalDocument: (input: SaveClinicalDocumentInput) => Promise<void>;
  createAmendmentDocument: (
    encounterId: number,
    patientId: number,
    previousDocId: number,
    note: string,
  ) => Promise<void>;
  repeatLastPrescription: (
    patientId: number,
    encounterId: number,
  ) => Promise<MedicationRequest>;
  onOpenPatientCard: () => void;
};

const ActiveExaminationForm = ({
  currentUser,
  patient,
  encounter,
  existingDoc,
  isLocked,
  icd10List,
  drugsList,
  conditions,
  prescriptions,
  observations,
  observationCodes,
  saveClinicalDocument,
  createAmendmentDocument,
  repeatLastPrescription,
  onOpenPatientCard,
}: ActiveExaminationFormProps) => {
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [amendmentModalOpen, setAmendmentModalOpen] = useState(false);
  const [amendmentNote, setAmendmentNote] = useState("");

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
          condition.patient_id === patient?.id &&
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

    return prescriptions
      .filter(
        (prescription) =>
          prescription.patient_id === patient?.id &&
          prescription.status === "active",
      )
      .map((prescription) => ({
        drug_id: prescription.drug_id,
        dosage_text: prescription.dosage_text,
        packs: prescription.packs,
        is_chronic: prescription.is_chronic,
        previous_request_id: null,
      }));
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

  const handleRepeatLastPrescription = async () => {
    if (!patient || !encounter) return;
    const patientPrescriptions = prescriptions.filter(
      (prescription) => prescription.patient_id === patient.id,
    );
    const sourcePrescription =
      patientPrescriptions.find(
        (prescription) =>
          prescription.status === "active" && prescription.is_chronic,
      ) ??
      patientPrescriptions.find(
        (prescription) => prescription.status === "active",
      ) ??
      patientPrescriptions[0] ??
      prescriptions[0];
    if (
      sourcePrescription &&
      prescriptionsList.some(
        (item) => item.drug_id === sourcePrescription.drug_id,
      )
    ) {
      toast.error("Liek už je v predpise.");
      return;
    }

    try {
      const repeated = await repeatLastPrescription(patient.id, encounter.id);
      if (prescriptionsList.some((item) => item.drug_id === repeated.drug_id)) {
        toast.error("Liek už je v predpise.");
        return;
      }

      setPrescriptionsList((current) => [
        ...current,
        {
          drug_id: repeated.drug_id,
          dosage_text: repeated.dosage_text,
          packs: repeated.packs,
          is_chronic: repeated.is_chronic,
          previous_request_id: repeated.previous_request_id ?? null,
        },
      ]);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Predpis sa nepodarilo zopakovať.",
      );
    }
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

  const handleSaveDraft = async () => {
    if (!encounter || !patient) return;
    try {
      await saveClinicalDocument({
        encounterId: encounter.id,
        patientId: patient.id,
        content: createDocumentContent(),
        diagnoses: activeDiagnoses,
        prescriptions: prescriptionsList,
        isFinal: false,
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Koncept vyšetrenia sa nepodarilo uložiť.",
      );
    }
  };

  const handleConfirmClose = async () => {
    if (!encounter || !patient) return;
    try {
      await saveClinicalDocument({
        encounterId: encounter.id,
        patientId: patient.id,
        content: createDocumentContent(),
        diagnoses: activeDiagnoses,
        prescriptions: prescriptionsList,
        isFinal: true,
      });
      setCloseModalOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Vyšetrenie sa nepodarilo uzavrieť.",
      );
    }
  };

  const handleConfirmAmendment = async () => {
    if (!existingDoc || !patient || !encounter || !amendmentNote.trim()) return;
    try {
      await createAmendmentDocument(
        encounter.id,
        patient.id,
        existingDoc.id,
        amendmentNote.trim(),
      );
      setAmendmentModalOpen(false);
      setAmendmentNote("");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Dodatok sa nepodarilo uložiť.",
      );
    }
  };

  return (
    <div className="space-y-5">
      <ExaminationHeader
        currentUser={currentUser}
        encounter={encounter}
        existingDoc={existingDoc}
        isLocked={isLocked}
        onSaveDraft={handleSaveDraft}
        onClose={() => setCloseModalOpen(true)}
        onAddAmendment={() => setAmendmentModalOpen(true)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        <aside className="lg:col-span-1 space-y-4">
          <PatientSummary
            patient={patient}
            encounter={encounter}
            observations={observations}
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
            onRepeatLast={handleRepeatLastPrescription}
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
        onConfirm={handleConfirmClose}
        onCancel={() => setCloseModalOpen(false)}
      />

      <AmendmentModal
        isOpen={amendmentModalOpen}
        note={amendmentNote}
        onNoteChange={setAmendmentNote}
        onCancel={() => setAmendmentModalOpen(false)}
        onConfirm={handleConfirmAmendment}
      />

    </div>
  );
};

export const ActiveExamination = () => {
  const router = useRouter();
  const [data, setData] = useState<ActiveExaminationData | null>(null);
  const [selectedEncounterId, setSelectedEncounterId] = useState<number | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isActive = true;
    void getActiveExaminationData()
      .then((loadedData) => {
        if (!isActive) return;
        setData(loadedData);
        setSelectedEncounterId(
          (currentId) =>
            currentId ?? getPreferredEncounter(loadedData)?.id ?? null,
        );
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Údaje vyšetrenia sa nepodarilo načítať.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [loadAttempt]);

  const refreshData = async () => {
    const loadedData = await getActiveExaminationData();
    setData(loadedData);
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

  const handleSaveClinicalDocument = async (
    input: SaveClinicalDocumentInput,
  ) => {
    await saveClinicalDocumentService(input);
    toast.success(
      input.isFinal
        ? "Vyšetrenie bolo úspešne uzavreté."
        : "Koncept vyšetrenia bol uložený.",
    );
    await refreshAfterMutation();
  };

  const handleCreateAmendment = async (
    encounterId: number,
    patientId: number,
    previousDocId: number,
    note: string,
  ) => {
    await createAmendmentDocumentService(
      encounterId,
      patientId,
      previousDocId,
      note,
    );
    toast.success("Dodatok bol úspešne pridaný k zdravotnému záznamu.");
    await refreshAfterMutation();
  };

  const handleRepeatPrescription = async (
    patientId: number,
    encounterId: number,
  ) => {
    const repeatedPrescription = await repeatPatientPrescription(
      patientId,
      encounterId,
    );
    toast.success(
      `Opakovaný predpis na ${repeatedPrescription.drug.name} bol úspešne vystavený.`,
    );
    await refreshAfterMutation();
    return repeatedPrescription;
  };

  if (isLoading) {
    return <p className="text-sm text-muted">Načítavam vyšetrenie...</p>;
  }

  if (loadError) {
    return (
      <div className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        <p>{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            setLoadError(null);
            setLoadAttempt((attempt) => attempt + 1);
          }}
          className="rounded border border-red-300 px-3 py-1.5 font-medium hover:bg-red-100"
        >
          Skúsiť znova
        </button>
      </div>
    );
  }

  if (!data) return null;

  const encounter =
    data.encounters.find((item) => item.id === selectedEncounterId) ??
    getPreferredEncounter(data);
  const patient = data.patients.find(
    (item) => item.id === encounter?.patient_id,
  );
  const existingDoc = data.clinicalDocuments
    .filter((document) => document.encounter_id === encounter?.id)
    .sort(
      (first, second) =>
        new Date(second.created_at).getTime() -
        new Date(first.created_at).getTime(),
    )[0];
  const isLocked = existingDoc?.status === "final";
  const formKey = `${patient?.id ?? "new"}-${encounter?.id ?? "new"}-${existingDoc?.id ?? "draft"}-${existingDoc?.version ?? 0}`;

  if (!encounter || !patient) {
    return (
      <p className="rounded-lg border border-border bg-white p-4 text-sm text-muted">
        Momentálne nie je dostupná žiadna aktívna návšteva na vyšetrenie.
      </p>
    );
  }

  return (
    <ActiveExaminationForm
      key={formKey}
      currentUser={data.currentUser}
      patient={patient}
      encounter={encounter}
      existingDoc={existingDoc}
      isLocked={isLocked}
      icd10List={data.icd10List}
      drugsList={data.drugsList}
      conditions={data.conditions}
      prescriptions={data.prescriptions}
      observations={data.observations}
      observationCodes={data.observationCodes}
      saveClinicalDocument={handleSaveClinicalDocument}
      createAmendmentDocument={handleCreateAmendment}
      repeatLastPrescription={handleRepeatPrescription}
      onOpenPatientCard={() => router.push("/pacient-karta")}
    />
  );
};
