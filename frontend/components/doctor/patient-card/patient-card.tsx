"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { HormoneTrendChart } from "./hormone-trend-chart";
import { PatientPdfExportModal } from "@/components/common/patient-pdf-export-modal";
import { PatientCardHeader } from "@/components/doctor/patient-card/patient-card-header";
import { PatientCardTabs } from "./patient-card-tabs";
import {
  getPatientCardData,
  repeatPatientPrescription,
  type PatientCardData,
} from "@/services/patient-card.service";

export const PatientCard = () => {
  const router = useRouter();
  const [data, setData] = useState<PatientCardData | null>(null);
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [exportPdfOpen, setExportPdfOpen] = useState(false);

  useEffect(() => {
    let isActive = true;
    void getPatientCardData()
      .then((loadedData) => {
        if (!isActive) return;
        setData(loadedData);
        setSelectedPatientId((currentId) =>
          loadedData.patients.some((item) => item.id === currentId)
            ? currentId
            : (loadedData.patients[0]?.id ?? null),
        );
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Kartu pacienta sa nepodarilo načítať.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [loadAttempt]);

  const patient = data?.patients.find((item) => item.id === selectedPatientId);
  const patientId = patient?.id;
  const patientConditions = useMemo(
    () =>
      data?.conditions.filter(
        (condition) =>
          condition.patient_id === patientId &&
          condition.clinical_status === "active",
      ) ?? [],
    [data, patientId],
  );
  const patientObs = useMemo(
    () =>
      data?.observations.filter((item) => item.patient_id === patientId) ?? [],
    [data, patientId],
  );
  const latestLabMap = useMemo(() => {
    const latestObservations = new Map<number, (typeof patientObs)[number]>();
    [...patientObs]
      .filter(
        (observation) =>
          [1, 2, 3, 4].includes(observation.code_id) &&
          observation.status !== "entered_in_error",
      )
      .sort((first, second) => {
        const firstTime = Math.max(
          new Date(first.issued_at || 0).getTime(),
          new Date(first.effective_at).getTime(),
        );
        const secondTime = Math.max(
          new Date(second.issued_at || 0).getTime(),
          new Date(second.effective_at).getTime(),
        );
        return firstTime - secondTime;
      })
      .forEach((observation) =>
        latestObservations.set(observation.code_id, observation),
      );
    return latestObservations;
  }, [patientObs]);
  const latestLabs = Array.from(latestLabMap.values());
  const vitalsObs = patientObs.filter((item) =>
    [5, 6, 7, 8, 9].includes(item.code_id),
  );
  const patientLabOrders =
    data?.labOrders.filter((item) => item.patient_id === patientId) ?? [];
  const patientPresc =
    data?.prescriptions.filter((item) => item.patient_id === patientId) ?? [];
  const patientDocs =
    data?.clinicalDocuments.filter((item) => item.patient_id === patientId) ??
    [];
  const patientEncounters =
    data?.encounters.filter((item) => item.patient_id === patientId) ?? [];
  const activeEncounter = patientEncounters.find(
    (item) => item.status === "arrived" || item.status === "in_progress",
  );

  if (isLoading) {
    return <p className="text-sm text-muted">Načítavam kartu pacienta...</p>;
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

  if (!data || !patient) return null;

  return (
    <div className="space-y-5">
      <PatientCardHeader
        patient={patient}
        patients={data.patients}
        patientConditions={patientConditions}
        latestLabMap={latestLabMap}
        latestLabs={latestLabs}
        observationCodes={data.observationCodes}
        referenceRanges={data.referenceRanges}
        activeEncounter={activeEncounter}
        onSelectPatient={setSelectedPatientId}
        onExport={() => setExportPdfOpen(true)}
        onStartEncounter={(encounter) => {
          router.push(
            `/pacienti/${encounter.patient_id}/vysetrenie/${encounter.id}?tab=karta`,
          );
        }}
      />

      {/* Trend hormónov: Chart & Table Component */}
      <HormoneTrendChart
        observations={patientObs}
        codes={data.observationCodes}
        referenceRanges={data.referenceRanges}
      />

      <PatientCardTabs
        patient={patient}
        patientEncounters={patientEncounters}
        patientLabOrders={patientLabOrders}
        patientConditions={patientConditions}
        patientPresc={patientPresc}
        patientDocs={patientDocs}
        patientObs={patientObs}
        vitalsObs={vitalsObs}
        latestLabMap={latestLabMap}
        observationCodes={data.observationCodes}
        referenceRanges={data.referenceRanges}
        onRepeatPrescription={async () => {
          if (patientEncounters.length === 0) {
            toast.error("Pacient nemá zaznamenanú návštevu.");
            return;
          }

          try {
            const repeatedPrescription = await repeatPatientPrescription(
              patient.id,
              patientEncounters[0].id,
            );
            setData((currentData) =>
              currentData
                ? {
                    ...currentData,
                    prescriptions: [
                      repeatedPrescription,
                      ...currentData.prescriptions,
                    ],
                  }
                : currentData,
            );
            toast.success(
              `Opakovaný predpis na ${repeatedPrescription.drug.name} bol úspešne vystavený`,
            );
          } catch (error) {
            toast.error(
              error instanceof Error
                ? error.message
                : "Predpis sa nepodarilo zopakovať.",
            );
          }
        }}
        onExportDocument={() => setExportPdfOpen(true)}
      />

      {/* PDF Export Modal */}
      <PatientPdfExportModal
        isOpen={exportPdfOpen}
        onClose={() => setExportPdfOpen(false)}
        patient={patient}
        doctor={data.currentUser}
        encounter={activeEncounter || patientEncounters[0]}
        document={patientDocs[0]}
        conditions={patientConditions}
        observations={patientObs}
        observationCodes={data.observationCodes}
        referenceRanges={data.referenceRanges}
        prescriptions={patientPresc}
        onExportSuccess={toast.success}
      />
    </div>
  );
};
