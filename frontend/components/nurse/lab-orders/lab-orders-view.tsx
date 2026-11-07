"use client";

import React, { useEffect, useState } from "react";
import { FlaskConical, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import type { LabOrder } from "@/types/lab-order";
import { CollectSpecimenModal } from "@/components/nurse/lab-orders/collect-specimen-modal";
import { NewLabOrderModal } from "@/components/nurse/lab-orders/new-lab-order-modal";
import { LabOrdersTable } from "@/components/nurse/lab-orders/lab-orders-table";
import {
  getActiveLabOrders,
  getObservationCodes,
} from "@/services/lab-order.service";
import { getEncountersForDay } from "@/services/encounter.service";
import { getPatients } from "@/services/patient.service";
import type { Patient } from "@/types/patient";
import type { Encounter } from "@/types/encounter";
import type { ObservationCode } from "@/types/observation";
import { toast } from "sonner";
import { getLocalDateKey } from "@/utils/formatters";

export const LabOrdersView = () => {
  const router = useRouter();
  const [labOrders, setLabOrders] = useState<LabOrder[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [observationCodes, setObservationCodes] = useState<ObservationCode[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [collectOrder, setCollectOrder] = useState<LabOrder | null>(null);

  useEffect(() => {
    let isActive = true;

    void Promise.all([
      getActiveLabOrders(),
      getPatients(),
      getEncountersForDay(getLocalDateKey()),
      getObservationCodes(),
    ])
      .then(
        ([
          loadedLabOrders,
          loadedPatients,
          loadedEncounters,
          loadedObservationCodes,
        ]) => {
          if (!isActive) return;
          setLabOrders(loadedLabOrders);
          setPatients(loadedPatients);
          setEncounters(loadedEncounters);
          setObservationCodes(loadedObservationCodes);
        },
      )
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Laboratórne žiadanky sa nepodarilo načítať.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [loadAttempt]);

  const presentPatients = patients.filter((patient) =>
    encounters.some(
      (encounter) =>
        encounter.patient_id === patient.id &&
        (encounter.status === "arrived" || encounter.status === "in_progress"),
    ),
  );
  const activeEncounters = encounters.filter(
    (encounter) =>
      encounter.status === "arrived" || encounter.status === "in_progress",
  );
  const labCodes = observationCodes.filter(
    (code) => code.category === "laboratory",
  );

  const openCreateModal = () => {
    setIsCreateOpen(true);
  };

  const openCollectModal = (order: LabOrder) => {
    setCollectOrder(order);
  };

  if (isLoading) {
    return <p role="status">Načítavam laboratórne žiadanky…</p>;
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
    <div className="space-y-5">
      <div className="bg-white rounded-lg border border-border p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-primary" />
              <h2 className="text-base font-bold text-foreground">
                Laboratórne žiadanky a evidencia odberov
              </h2>
            </div>
            <p className="text-xs text-muted mt-0.5">
              Správa elektronických žiadaniek (HL7 ORM), odberov krvi a
              čiarových kódov skúmaviek
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="px-3.5 py-2 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nová žiadanka</span>
          </button>
        </div>
      </div>

      <LabOrdersTable
        orders={labOrders}
        patients={patients}
        labCodes={labCodes}
        onCollect={openCollectModal}
        onEnterResults={() => router.push("/vysledky")}
      />

      {isCreateOpen && (
        <NewLabOrderModal
          patients={presentPatients}
          encounters={activeEncounters}
          labCodes={labCodes}
          onClose={() => setIsCreateOpen(false)}
          onCreated={(newOrder) => {
            setLabOrders((currentOrders) => [newOrder, ...currentOrders]);
            setIsCreateOpen(false);
            toast.success(
              "Žiadanka na laboratórne vyšetrenie bola vytvorená",
            );
          }}
        />
      )}

      {collectOrder && (
        <CollectSpecimenModal
          order={collectOrder}
          onClose={() => setCollectOrder(null)}
          onCollected={(collectedOrder) => {
            setLabOrders((currentOrders) =>
              currentOrders.map((order) =>
                order.id === collectedOrder.id ? collectedOrder : order,
              ),
            );
            setCollectOrder(null);
            toast.success("Odber biologického materiálu bol potvrdený");
          }}
        />
      )}
    </div>
  );
};
