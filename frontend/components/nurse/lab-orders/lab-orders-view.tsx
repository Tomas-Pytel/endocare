"use client";

import React, { useEffect, useState } from "react";
import { FlaskConical, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import type { LabOrder, LabOrderPriority } from "@/types/common";
import { CollectSpecimenModal } from "@/components/nurse/lab-orders/collect-specimen-modal";
import { NewLabOrderModal } from "@/components/nurse/lab-orders/new-lab-order-modal";
import { LabOrdersTable } from "@/components/nurse/lab-orders/lab-orders-table";
import {
  confirmSpecimenCollection,
  createLabOrder,
  getLabOrders,
  getObservationCodes,
} from "@/services/lab-order.service";
import { getEncounters } from "@/services/encounter.service";
import { getPatients } from "@/services/patient.service";
import type { Encounter, ObservationCode, Patient } from "@/types/common";
import { toast } from "sonner";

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
  const [selectedPatientId, setSelectedPatientId] = useState(0);
  const [selectedItems, setSelectedItems] = useState<number[]>([1, 2]);
  const [priority, setPriority] = useState<LabOrderPriority>("routine");
  const [fasting, setFasting] = useState(true);
  const [orderNote, setOrderNote] = useState("");
  const [collectOrder, setCollectOrder] = useState<LabOrder | null>(null);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [collectError, setCollectError] = useState("");

  useEffect(() => {
    let isActive = true;

    void Promise.all([
      getLabOrders(),
      getPatients(),
      getEncounters(),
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
  const labCodes = observationCodes.filter(
    (code) => code.category === "laboratory",
  );

  const toggleItem = (id: number) => {
    setSelectedItems((previous) =>
      previous.includes(id)
        ? previous.length > 1
          ? previous.filter((itemId) => itemId !== id)
          : previous
        : [...previous, id],
    );
  };

  const openCreateModal = () => {
    if (presentPatients.length > 0) {
      setSelectedPatientId(presentPatients[0].id);
    }
    setIsCreateOpen(true);
  };

  const handleCreateOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    if (selectedItems.length === 0 || !selectedPatientId) return;

    const activeEncounter = encounters.find(
      (encounter) =>
        encounter.patient_id === selectedPatientId &&
        (encounter.status === "arrived" || encounter.status === "in_progress"),
    );
    if (!activeEncounter) {
      toast.error("Pacient nemá aktívnu návštevu.");
      return;
    }

    try {
      const newOrder = await createLabOrder({
        patientId: selectedPatientId,
        encounterId: activeEncounter.id,
        items: selectedItems,
        priority,
        fasting,
        note: orderNote,
      });
      setLabOrders((currentOrders) => [newOrder, ...currentOrders]);
      setIsCreateOpen(false);
      toast.success(
        `Žiadanka na laboratórne vyšetrenie bola vytvorená (Kód: ${newOrder.specimen_barcode})`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Laboratórnu žiadanku sa nepodarilo vytvoriť.",
      );
    }
  };

  const openCollectModal = (order: LabOrder) => {
    setCollectOrder(order);
    setBarcodeInput(
      order.specimen_barcode ||
        `SK-2026-${Math.floor(100000 + Math.random() * 900000)}`,
    );
    setCollectError("");
  };

  const handleConfirmCollect = async () => {
    if (!collectOrder) return;
    if (!barcodeInput.trim()) {
      setCollectError("Čiarový kód skúmavky je povinný");
      return;
    }

    try {
      const collectedOrder = await confirmSpecimenCollection(
        collectOrder.id,
        barcodeInput.trim(),
      );
      setLabOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === collectedOrder.id ? collectedOrder : order,
        ),
      );
      setCollectOrder(null);
      toast.success("Odber biologického materiálu bol potvrdený");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Odber biologického materiálu sa nepodarilo potvrdiť.",
      );
    }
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
          encounters={encounters}
          labCodes={labCodes}
          selectedPatientId={selectedPatientId}
          onPatientChange={setSelectedPatientId}
          selectedItems={selectedItems}
          onToggleItem={toggleItem}
          priority={priority}
          onPriorityChange={setPriority}
          fasting={fasting}
          onFastingChange={setFasting}
          orderNote={orderNote}
          onOrderNoteChange={setOrderNote}
          onSubmit={handleCreateOrder}
          onClose={() => setIsCreateOpen(false)}
        />
      )}

      {collectOrder && (
        <CollectSpecimenModal
          barcode={barcodeInput}
          error={collectError}
          onBarcodeChange={(value) => {
            setBarcodeInput(value);
            if (collectError) setCollectError("");
          }}
          onConfirm={handleConfirmCollect}
          onClose={() => setCollectOrder(null)}
        />
      )}
    </div>
  );
};
