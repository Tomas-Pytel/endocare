"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { ConfirmModal } from "@/components/common/confirm-modal";
import { AmendmentModal } from "./amendment-modal";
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
import { getEncountersForDay } from "@/services/encounter.service";
import { useSessionUser } from "@/components/common/auth-gate";
import {
  examinationSchema,
  type ExaminationFormInput,
  type ExaminationFormValues,
} from "@/schemas/clinical-document.schema";
import { getLocalDateKey } from "@/utils/formatters";
import type { Patient } from "@/types/patient";
import type { Encounter } from "@/types/encounter";
import type { ObservationCode, VitalObservation } from "@/types/observation";
import type { ClinicalDocument, PatientCondition, PatientMedicationRequest } from "@/types/clinical-document";
import type { Drug, ICD10 } from "@/types/reference-data";
import { downloadDocumentPdf } from "@/utils/pdf-export";

type ActiveExaminationData = {
  encounter: Encounter;
  patient: Patient;
  existingDoc?: ClinicalDocument;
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

const tiradsOptions = ["", "1", "2", "3", "4", "5"] as const;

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
    observationCodes,
    vitals,
    labs,
  ] = await Promise.all([
    getPatient(encounter.patient_id),
    getEncounterDocuments(encounter.id),
    getPatientConditions(encounter.patient_id),
    getPatientMedicationRequests(encounter.patient_id),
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
  medicationRequests: PatientMedicationRequest[];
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
  medicationRequests,
  conditions,
  vitals,
  labs,
  observationCodes,
  onRefresh,
  onOpenPatientCard,
}: ActiveExaminationFormProps) => {
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [amendmentOpen, setAmendmentOpen] = useState(false);
  const [pendingFinish, setPendingFinish] =
    useState<ExaminationFormValues | null>(null);
  const [diagSearch, setDiagSearch] = useState("");
  const [drugSearch, setDrugSearch] = useState("");
  const [knownDiagnoses, setKnownDiagnoses] = useState<
    Record<number, ICD10>
  >(() => {
    const diagnosesById: Record<number, ICD10> = {};
    conditions.forEach((condition) => {
      diagnosesById[condition.icd10.id] = condition.icd10;
    });
    existingDoc?.diagnoses.forEach((diagnosis) => {
      diagnosesById[diagnosis.id] = diagnosis;
    });
    return diagnosesById;
  });
  const [knownDrugs, setKnownDrugs] = useState<Record<number, Drug>>(() => {
    const drugsById: Record<number, Drug> = {};
    medicationRequests.forEach((request) => {
      drugsById[request.drug.id] = request.drug;
    });
    existingDoc?.prescriptions.forEach((prescription) => {
      drugsById[prescription.drug.id] = prescription.drug;
    });
    return drugsById;
  });

  const {
    control,
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<ExaminationFormInput, unknown, ExaminationFormValues>({
    resolver: zodResolver(examinationSchema),
    defaultValues: {
      content: {
        anamnesis: existingDoc?.content.anamnesis ?? "",
        objective: existingDoc?.content.objective ?? "",
        evaluation: existingDoc?.content.evaluation ?? "",
        recommendations: existingDoc?.content.recommendations ?? "",
        usg: {
          right_lobe_vol_ml:
            existingDoc?.content.usg?.right_lobe_vol_ml?.toString() ?? "",
          left_lobe_vol_ml:
            existingDoc?.content.usg?.left_lobe_vol_ml?.toString() ?? "",
          tirads:
            tiradsOptions.find(
              (value) =>
                value === existingDoc?.content.usg?.tirads?.toString(),
            ) ?? "",
          findings: existingDoc?.content.usg?.findings ?? "",
        },
      },
      icd10_ids:
        existingDoc?.icd10_ids ??
        conditions
          .filter((condition) => condition.clinical_status === "active")
          .map((condition) => condition.icd10_id),
      prescriptions:
        existingDoc?.prescriptions.map((prescription) => ({
          drug_id: prescription.drug_id,
          dosage_text: prescription.dosage_text,
          packs: String(prescription.packs),
          is_chronic: prescription.is_chronic,
          previous_request_id: prescription.previous_request_id,
        })) ?? [],
    },
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "prescriptions",
  });
  const activeDiagnoses = useWatch({ control, name: "icd10_ids" }) ?? [];

  const handleAddDiagnosis = (diagnosis: ICD10) => {
    setKnownDiagnoses((current) => ({
      ...current,
      [diagnosis.id]: diagnosis,
    }));
    if (!activeDiagnoses.includes(diagnosis.id)) {
      setValue("icd10_ids", [...activeDiagnoses, diagnosis.id], {
        shouldDirty: true,
      });
    }
    setDiagSearch("");
  };

  const handleRemoveDiagnosis = (icd10Id: number) => {
    setValue(
      "icd10_ids",
      activeDiagnoses.filter((diagnosis) => diagnosis !== icd10Id),
      { shouldDirty: true },
    );
  };

  const handleAddPrescription = (drug: Drug) => {
    if (
      getValues("prescriptions").some(
        ({ drug_id }) => drug_id === drug.id,
      )
    ) {
      toast.error("Liek už je v predpise.");
      return;
    }

    setKnownDrugs((current) => ({ ...current, [drug.id]: drug }));
    append({
      drug_id: drug.id,
      dosage_text: "",
      packs: "1",
      is_chronic: false,
      previous_request_id: null,
    });
    setDrugSearch("");
  };

  const handleRepeatLastPrescription = () => {
    const activeRequests = medicationRequests.filter(
      (request) => request.status === "active",
    );
    if (activeRequests.length === 0) {
      toast.error("Pacient nemá aktívny predpis, ktorý možno zopakovať.");
      return;
    }

    const latestRequest = activeRequests.reduce((latest, request) =>
      Date.parse(request.created_at) > Date.parse(latest.created_at)
        ? request
        : latest,
    );
    const lastEncounterRequests = activeRequests.filter(
      (request) => request.encounter_id === latestRequest.encounter_id,
    );
    const existingDrugIds = new Set(
      getValues("prescriptions").map(({ drug_id }) => drug_id),
    );
    const skippedDrugNames: string[] = [];
    const unregisteredDrugNames: string[] = [];
    let addedCount = 0;

    lastEncounterRequests.forEach((request) => {
      if (request.drug.is_active === false) {
        unregisteredDrugNames.push(request.drug.name);
        return;
      }

      if (existingDrugIds.has(request.drug_id)) {
        skippedDrugNames.push(request.drug.name);
        return;
      }

      setKnownDrugs((current) => ({
        ...current,
        [request.drug.id]: request.drug,
      }));
      append({
        drug_id: request.drug_id,
        dosage_text: request.dosage_text,
        packs: String(request.packs),
        is_chronic: request.is_chronic,
        previous_request_id: request.id,
      });
      existingDrugIds.add(request.drug_id);
      addedCount += 1;
    });

    if (addedCount > 0) {
      toast.success(`Do predpisu sa skopírovali lieky: ${addedCount}.`);
    }
    if (skippedDrugNames.length > 0) {
      toast.error(
        `Už v predpise (preskočené): ${skippedDrugNames.join(", ")}.`,
      );
    }
    if (unregisteredDrugNames.length > 0) {
      toast.error(
        `Bez platnej registrácie (preskočené): ${unregisteredDrugNames.join(", ")}`,
      );
    }
  };

  const handleSaveDraft = handleSubmit(async (values) => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await saveClinicalDocumentDraft(encounter.id, values);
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
  });

  const handleRequestClose = handleSubmit((values) => {
    setPendingFinish(values);
  });

  const handleConfirmClose = async () => {
    if (isSaving || pendingFinish === null) return;
    setIsSaving(true);
    try {
      await finishExamination(encounter.id, pendingFinish);
      setPendingFinish(null);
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
  const handleExportPdf = async () => {
    if (!existingDoc || existingDoc.status !== "final") return;
    setIsExporting(true);
    try {
      await downloadDocumentPdf({
        patient,
        document: existingDoc,
        authorName: doctorName,
      });
      toast.success("PDF bolo stiahnuté.");
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : "PDF sa nepodarilo vytvoriť.",
      );
    } finally {
      setIsExporting(false);
    }
  };
  const conditionsToResolve =
    pendingFinish === null
      ? []
      : conditions
          .filter(
            (condition) =>
              condition.clinical_status === "active" &&
              !pendingFinish.icd10_ids.includes(condition.icd10_id),
          )
          .map((condition) => ({
            id: condition.id,
            diagnosis: condition.icd10,
          }));

  return (
    <div className="space-y-5">
      <ExaminationHeader
        doctorName={doctorName}
        encounter={encounter}
        existingDoc={existingDoc}
        isLocked={isLocked}
        isSaving={isSaving}
        {...(existingDoc?.status === "final"
          ? { onExport: handleExportPdf, isExporting }
          : {})}
        {...(isLocked && existingDoc?.status === "final"
          ? { onAddAmendment: () => setAmendmentOpen(true) }
          : {})}
        onSaveDraft={() => {
          void handleSaveDraft();
        }}
        onClose={() => {
          void handleRequestClose();
        }}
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
            anamnesisRegistration={register("content.anamnesis")}
            anamnesisError={errors.content?.anamnesis?.message}
            objectiveRegistration={register("content.objective")}
            objectiveError={errors.content?.objective?.message}
            evaluationRegistration={register("content.evaluation")}
            evaluationError={errors.content?.evaluation?.message}
            recommendationsRegistration={register("content.recommendations")}
            recommendationsError={errors.content?.recommendations?.message}
          />
          <Diagnoses
            isLocked={isLocked}
            knownDiagnoses={knownDiagnoses}
            diagnoses={activeDiagnoses}
            search={diagSearch}
            onSearchChange={setDiagSearch}
            onAdd={handleAddDiagnosis}
            onRemove={handleRemoveDiagnosis}
          />
          <Ultrasound
            isLocked={isLocked}
            rightLobeVolRegistration={register(
              "content.usg.right_lobe_vol_ml",
            )}
            rightLobeVolError={
              errors.content?.usg?.right_lobe_vol_ml?.message
            }
            leftLobeVolRegistration={register(
              "content.usg.left_lobe_vol_ml",
            )}
            leftLobeVolError={errors.content?.usg?.left_lobe_vol_ml?.message}
            tiradsRegistration={register("content.usg.tirads")}
            tiradsError={errors.content?.usg?.tirads?.message}
            findingsRegistration={register("content.usg.findings")}
            findingsError={errors.content?.usg?.findings?.message}
          />
          <DrugPrescription
            isLocked={isLocked}
            knownDrugs={knownDrugs}
            fields={fields}
            register={register}
            errors={errors}
            search={drugSearch}
            onSearchChange={setDrugSearch}
            onAdd={handleAddPrescription}
            onRepeatLast={handleRepeatLastPrescription}
            onRemove={remove}
          />
        </div>
      </div>

      <ConfirmModal
        isOpen={pendingFinish !== null}
        title="Uzavretie vyšetrenia"
        message="Po uzavretí už záznam nebude možné upraviť (len dodatkom). Vyšetrenie sa uzamkne a pacient opustí čakáreň. Naozaj si želáte vyšetrenie uzavrieť?"
        confirmLabel="Áno, uzavrieť vyšetrenie"
        cancelLabel="Ešte upraviť"
        isDestructive={false}
        isBusy={isSaving}
        onConfirm={() => {
          void handleConfirmClose();
        }}
        onCancel={() => setPendingFinish(null)}
      >
        {conditionsToResolve.length > 0 && (
          <div className="mb-4 text-xs text-foreground">
            <p className="font-semibold">
              Pri uzavretí sa ukončia tieto diagnózy:
            </p>
            <ul className="mt-1 list-disc pl-5">
              {conditionsToResolve.map(({ id, diagnosis }) => (
                <li key={id}>
                  {diagnosis.code} – {diagnosis.display_sk}
                </li>
              ))}
            </ul>
          </div>
        )}
      </ConfirmModal>
      {amendmentOpen && existingDoc && (
        <AmendmentModal
          documentId={existingDoc.id}
          onClose={() => setAmendmentOpen(false)}
          onSaved={() => {
            setAmendmentOpen(false);
            toast.success("Dodatok bol pridaný k zdravotnému záznamu.");
            void onRefresh();
          }}
        />
      )}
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
        if (requestedEncounterId === null && "data" in result) {
          router.replace(`/vysetrenie?encounter_id=${result.data.encounter.id}`);
        }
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
  }, [loadAttempt, loadKey, requestedEncounterId, router, sessionUser.id]);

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
      medicationRequests={data.prescriptions}
      conditions={data.conditions}
      vitals={data.vitals}
      labs={data.labs}
      observationCodes={data.observationCodes}
      onRefresh={refreshAfterMutation}
      onOpenPatientCard={() =>
        router.push(`/pacient-karta?patientId=${data.patient.id}`)
      }
    />
  );
};
