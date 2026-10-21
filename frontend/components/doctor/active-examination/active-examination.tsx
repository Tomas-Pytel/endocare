"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/common/confirm-modal";
import { PatientPdfExportModal } from "@/components/common/patient-pdf-export-modal";
import { AmendmentModal } from "./amendment-modal";
import { ClinicalNotes } from "./clinical-notes";
import { Diagnoses } from "./diagnoses";
import { ExaminationHeader } from "./examination-header";
import { PatientSummary } from "./patient-summary";
import { DrugPrescription } from "./drug-prescription";
import { Ultrasound } from "./ultrasound";
import {
  createAmendmentDocument as createAmendmentDocumentService,
  getExaminationDefaults,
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
  Condition,
  Drug,
  Encounter,
  ExaminationDefaults,
  ExaminationDiagnosis,
  ExaminationPrescription,
  ICD10,
  MedicationRequest,
  Observation,
  ObservationCode,
  Patient,
  ReferenceRange,
} from "@/types/common";

type ActiveExaminationData = PatientCardData & {
  icd10List: ICD10[];
  drugsList: Drug[];
  defaults: ExaminationDefaults;
};

async function getActiveExaminationData(): Promise<ActiveExaminationData> {
  const [patientCardData, icd10List, drugsList, defaults] = await Promise.all([
    getPatientCardData(),
    getICD10List(),
    getDrugs(),
    getExaminationDefaults(),
  ]);
  return { ...patientCardData, icd10List, drugsList, defaults };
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
  defaults: ExaminationDefaults;
  icd10List: ICD10[];
  drugsList: Drug[];
  conditions: Condition[];
  prescriptions: MedicationRequest[];
  observations: Observation[];
  observationCodes: ObservationCode[];
  referenceRanges: ReferenceRange[];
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
  defaults,
  icd10List,
  drugsList,
  conditions,
  prescriptions,
  observations,
  observationCodes,
  referenceRanges,
  saveClinicalDocument,
  createAmendmentDocument,
  repeatLastPrescription,
  onOpenPatientCard,
}: ActiveExaminationFormProps) => {
  const [exportPdfOpen, setExportPdfOpen] = useState(false);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [amendmentModalOpen, setAmendmentModalOpen] = useState(false);
  const [amendmentNote, setAmendmentNote] = useState("");

  const [anamnesis, setAnamnesis] = useState(
    () => existingDoc?.content.anamnesis || defaults.content.anamnesis,
  );
  const [objective, setObjective] = useState(
    () => existingDoc?.content.objective || defaults.content.objective,
  );
  const [evaluation, setEvaluation] = useState(
    () => existingDoc?.content.evaluation || defaults.content.evaluation,
  );
  const [recommendations, setRecommendations] = useState(
    () =>
      existingDoc?.content.recommendations || defaults.content.recommendations,
  );
  const [activeDiagnoses, setActiveDiagnoses] = useState<
    ExaminationDiagnosis[]
  >(() => {
    if (existingDoc?.content.diagnoses?.length) {
      return existingDoc.content.diagnoses;
    }

    const patientConditions = conditions
      .filter(
        (condition) =>
          condition.patient_id === patient?.id &&
          condition.clinical_status === "active",
      )
      .map((condition, index) => ({
        icd10Id: condition.icd10_id,
        role: index === 0 ? ("primary" as const) : ("secondary" as const),
      }));

    return patientConditions.length > 0
      ? patientConditions
      : defaults.diagnoses;
  });
  const [diagSearch, setDiagSearch] = useState("");
  const [rightLobeVol, setRightLobeVol] = useState(
    () =>
      existingDoc?.content.usg?.right_lobe_vol_ml?.toString() ||
      defaults.content.usg?.right_lobe_vol_ml?.toString() ||
      "",
  );
  const [leftLobeVol, setLeftLobeVol] = useState(
    () =>
      existingDoc?.content.usg?.left_lobe_vol_ml?.toString() ||
      defaults.content.usg?.left_lobe_vol_ml?.toString() ||
      "",
  );
  const [tirads, setTirads] = useState(
    () => existingDoc?.content.usg?.tirads ?? defaults.content.usg?.tirads ?? 1,
  );
  const [usgFindings, setUsgFindings] = useState(
    () =>
      existingDoc?.content.usg?.findings ||
      defaults.content.usg?.findings ||
      "",
  );
  const [prescriptionsList, setPrescriptionsList] = useState<
    ExaminationPrescription[]
  >(() => {
    if (existingDoc?.content.prescriptions?.length) {
      return existingDoc.content.prescriptions;
    }

    const patientPrescriptions = prescriptions
      .filter(
        (prescription) =>
          prescription.patient_id === patient?.id &&
          prescription.status === "active",
      )
      .map((prescription) => ({
        drugId: prescription.drug_id,
        dosageText: prescription.dosage_text,
        packs: prescription.packs,
        isChronic: prescription.is_chronic,
      }));

    return patientPrescriptions.length > 0
      ? patientPrescriptions
      : defaults.prescriptions;
  });
  const [drugSearch, setDrugSearch] = useState("");

  const handleAddDiagnosis = (icd10Id: number) => {
    if (!activeDiagnoses.some((diagnosis) => diagnosis.icd10Id === icd10Id)) {
      setActiveDiagnoses([...activeDiagnoses, { icd10Id, role: "secondary" }]);
    }
    setDiagSearch("");
  };

  const handleRemoveDiagnosis = (icd10Id: number) => {
    setActiveDiagnoses(
      activeDiagnoses.filter((diagnosis) => diagnosis.icd10Id !== icd10Id),
    );
  };

  const handleDiagnosisRoleChange = (
    icd10Id: number,
    role: ExaminationDiagnosis["role"],
  ) => {
    setActiveDiagnoses((current) =>
      current.map((diagnosis) =>
        diagnosis.icd10Id === icd10Id ? { ...diagnosis, role } : diagnosis,
      ),
    );
  };

  const handleAddPrescription = (drugId: number) => {
    setPrescriptionsList([
      ...prescriptionsList,
      { drugId, dosageText: "1 tbl ráno nalačno", packs: 1, isChronic: true },
    ]);
    setDrugSearch("");
  };

  const handleRepeatLastPrescription = async () => {
    if (!patient || !encounter) return;
    try {
      const repeated = await repeatLastPrescription(patient.id, encounter.id);

      setPrescriptionsList((current) => {
        const existingIndex = current.findIndex(
          (prescription) => prescription.drugId === repeated.drug_id,
        );
        if (existingIndex >= 0) {
          return current.map((prescription, index) =>
            index === existingIndex
              ? {
                  ...prescription,
                  dosageText: repeated.dosage_text || prescription.dosageText,
                  packs: (prescription.packs || 1) + 1,
                  isChronic: true,
                }
              : prescription,
          );
        }

        return [
          ...current,
          {
            drugId: repeated.drug_id,
            dosageText:
              repeated.dosage_text ||
              "1 tbl ráno nalačno (30 minút pred raňajkami)",
            packs: repeated.packs || 2,
            isChronic: true,
          },
        ];
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Predpis sa nepodarilo zopakovať.",
      );
    }
  };

  const createDocumentContent = () => ({
    anamnesis,
    objective,
    evaluation,
    recommendations,
    usg: {
      right_lobe_vol_ml: parseFloat(rightLobeVol) || undefined,
      left_lobe_vol_ml: parseFloat(leftLobeVol) || undefined,
      tirads,
      findings: usgFindings,
    },
  });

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
        onExport={() => setExportPdfOpen(true)}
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
            onRoleChange={handleDiagnosisRoleChange}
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
                    ? { ...prescription, dosageText: value }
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

      {patient && (
        <PatientPdfExportModal
          isOpen={exportPdfOpen}
          onClose={() => setExportPdfOpen(false)}
          patient={patient}
          doctor={currentUser}
          encounter={encounter}
          document={{
            id: existingDoc?.id ?? patient.id * 1000 + (encounter?.id ?? 0),
            patient_id: patient.id,
            encounter_id: encounter?.id || 1,
            author_id: currentUser?.id || 1,
            type_code: "11488-4",
            template_code: "ENDO_CHECKUP",
            title: `Lekársky nález — ${patient.family_name} ${patient.given_name}`,
            status: isLocked ? "final" : "draft",
            content: {
              ...createDocumentContent(),
              diagnoses: activeDiagnoses,
              prescriptions: prescriptionsList,
            },
            version: existingDoc?.version || 1,
            created_at: existingDoc?.created_at || new Date().toISOString(),
          }}
          conditions={conditions.filter(
            (condition) => condition.patient_id === patient.id,
          )}
          observations={observations.filter(
            (observation) => observation.patient_id === patient.id,
          )}
          observationCodes={observationCodes}
          referenceRanges={referenceRanges}
          prescriptions={prescriptions.filter(
            (prescription) => prescription.patient_id === patient.id,
          )}
          onExportSuccess={toast.success}
        />
      )}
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
      defaults={data.defaults}
      icd10List={data.icd10List}
      drugsList={data.drugsList}
      conditions={data.conditions}
      prescriptions={data.prescriptions}
      observations={data.observations}
      observationCodes={data.observationCodes}
      referenceRanges={data.referenceRanges}
      saveClinicalDocument={handleSaveClinicalDocument}
      createAmendmentDocument={handleCreateAmendment}
      repeatLastPrescription={handleRepeatPrescription}
      onOpenPatientCard={() => router.push("/pacient-karta")}
    />
  );
};
