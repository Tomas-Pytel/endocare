"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  LabOrder,
  ObservationCode,
  ObservationInterpretation,
  Patient,
  ReferenceRange,
} from "@/types/common";
import { LabResultsEmptyState } from "@/components/nurse/lab-results/lab-results-empty-state";
import { LabResultsForm } from "@/components/nurse/lab-results/lab-results-form";
import { LabResultsHeader } from "@/components/nurse/lab-results/lab-results-header";
import { getPatients } from "@/services/patient.service";
import {
  getActiveLabOrders,
  getObservationCodes,
} from "@/services/lab-order.service";
import {
  getReferenceRanges,
  submitLabResults,
  type LabResultInput,
} from "@/services/lab-result.service";
import { toast } from "sonner";

export const LabResultsEntry = () => {
  const router = useRouter();
  const [pendingOrders, setPendingOrders] = useState<LabOrder[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [observationCodes, setObservationCodes] = useState<ObservationCode[]>(
    [],
  );
  const [referenceRanges, setReferenceRanges] = useState<ReferenceRange[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isActive = true;
    void Promise.all([
      getActiveLabOrders(),
      getPatients(),
      getObservationCodes(),
      getReferenceRanges(),
    ])
      .then(([orders, loadedPatients, codes, ranges]) => {
        if (!isActive) return;
        const collectedOrders = orders.filter(
          (order) => order.collected_at !== null,
        );
        setPendingOrders(collectedOrders);
        setPatients(loadedPatients);
        setObservationCodes(codes);
        setReferenceRanges(ranges);
        setSelectedOrderId((currentId) =>
          collectedOrders.some((order) => order.id === currentId)
            ? currentId
            : (collectedOrders[0]?.id ?? 0),
        );
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Laboratórne výsledky sa nepodarilo načítať.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [loadAttempt]);

  const activeOrder =
    pendingOrders.find((order) => order.id === selectedOrderId) ||
    pendingOrders[0];
  const activePatient = patients.find(
    (patient) => patient.id === activeOrder?.patient_id,
  );

  const [values, setValues] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);

  const handleValueChange = (codeId: number, value: string) => {
    setValues((previous) => ({ ...previous, [codeId]: value }));
    if (error) setError(null);
  };

  const calculateInterpretation = (
    codeId: number,
    value: string,
  ): ObservationInterpretation | null => {
    const numericValue = parseFloat(value);
    if (isNaN(numericValue)) return null;

    const referenceRange = referenceRanges.find(
      (range) => range.code_id === codeId,
    );
    if (
      !referenceRange ||
      (referenceRange.low === null && referenceRange.high === null)
    ) {
      return null;
    }

    if (referenceRange.high !== null && numericValue > referenceRange.high) {
      return "H";
    }
    if (referenceRange.low !== null && numericValue < referenceRange.low) {
      return "L";
    }
    return "N";
  };

  const handleSaveResults = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeOrder) return;

    const resultsToSubmit: LabResultInput[] = [];
    for (const codeId of activeOrder.code_ids) {
      const value = parseFloat(values[codeId]);
      if (isNaN(value)) {
        const code = observationCodes.find((item) => item.id === codeId);
        setError(
          `Zadajte platnú číselnú hodnotu pre ${code?.display_sk || "analyt"}`,
        );
        return;
      }
      resultsToSubmit.push({ code_id: codeId, value_num: value });
    }

    try {
      await submitLabResults(activeOrder.id, resultsToSubmit);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Laboratórne výsledky sa nepodarilo uložiť.",
      );
      return;
    }

    setValues({});
    toast.success("Laboratórne výsledky boli uložené a validované.");
    try {
      const updatedOrders = await getActiveLabOrders();
      const updatedCollectedOrders = updatedOrders.filter(
        (order) => order.collected_at !== null,
      );
      setPendingOrders(updatedCollectedOrders);
      setSelectedOrderId(updatedCollectedOrders[0]?.id ?? 0);
    } catch (refreshError) {
      setError(
        refreshError instanceof Error
          ? `Výsledky boli uložené, ale zoznam žiadaniek sa nepodarilo obnoviť: ${refreshError.message}`
          : "Výsledky boli uložené, ale zoznam žiadaniek sa nepodarilo obnoviť.",
      );
    }
  };

  if (isLoading) {
    return <p role="status">Načítavam laboratórne výsledky…</p>;
  }

  if (loadError) {
    return (
      <div className="space-y-3" role="alert">
        <p>{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            setLoadError(null);
            setLoadAttempt((attempt) => attempt + 1);
          }}
          className="px-3 py-2 text-xs font-medium text-white bg-primary rounded-md cursor-pointer"
        >
          Skúsiť znova
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <LabResultsHeader
        pendingOrders={pendingOrders}
        patients={patients}
        activeOrderId={activeOrder?.id}
        onOrderChange={(orderId) => {
          setSelectedOrderId(orderId);
          setValues({});
          setError(null);
        }}
      />

      {!activeOrder ? (
        <LabResultsEmptyState
          onGoToOrders={() => router.push("/ziadanky")}
          onViewPatientResults={() => router.push("/pacient-karta")}
        />
      ) : (
        <LabResultsForm
          order={activeOrder}
          patient={activePatient}
          observationCodes={observationCodes}
          referenceRanges={referenceRanges}
          values={values}
          error={error}
          onValueChange={handleValueChange}
          calculateInterpretation={calculateInterpretation}
          onSubmit={handleSaveResults}
        />
      )}
    </div>
  );
};
