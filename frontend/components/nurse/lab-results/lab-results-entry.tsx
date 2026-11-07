"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Patient } from "@/types/patient";
import type { ObservationCode, ReferenceRange } from "@/types/observation";
import type { LabOrder } from "@/types/lab-order";
import { LabResultsEmptyState } from "@/components/nurse/lab-results/lab-results-empty-state";
import { LabResultsForm } from "@/components/nurse/lab-results/lab-results-form";
import { LabResultsHeader } from "@/components/nurse/lab-results/lab-results-header";
import { getPatients } from "@/services/patient.service";
import {
  getActiveLabOrders,
  getObservationCodes,
} from "@/services/lab-order.service";
import { getReferenceRanges } from "@/services/lab-result.service";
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

  const handleResultsSaved = async () => {
    toast.success("Laboratórne výsledky boli uložené a validované.");
    try {
      const updatedOrders = await getActiveLabOrders();
      const updatedCollectedOrders = updatedOrders.filter(
        (order) => order.collected_at !== null,
      );
      setPendingOrders(updatedCollectedOrders);
      setSelectedOrderId(updatedCollectedOrders[0]?.id ?? 0);
    } catch (refreshError) {
      throw new Error(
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
        onOrderChange={setSelectedOrderId}
      />

      {!activeOrder ? (
        <LabResultsEmptyState
          onGoToOrders={() => router.push("/ziadanky")}
        />
      ) : (
        <LabResultsForm
          key={activeOrder.id}
          order={activeOrder}
          patient={activePatient}
          observationCodes={observationCodes}
          referenceRanges={referenceRanges}
          onSaved={handleResultsSaved}
        />
      )}
    </div>
  );
};
