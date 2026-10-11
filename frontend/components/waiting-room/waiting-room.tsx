"use client";

import { useState, useMemo } from "react";
import { AppUser, Patient, Encounter, Appointment } from "@/types/common";
import { WaitingRoomHeader } from "@/components/waiting-room/waiting-room-header";
import { WaitingRoomSearch } from "@/components/waiting-room/waiting-room-search";
import { WaitingRoomTable } from "@/components/waiting-room/waiting-room-table";
import { AddPatientModal } from "@/components/waiting-room/add-patient-modal";
import { WaitingRoomStatsChart } from "@/components/waiting-room/waiting-room-stats-chart";
import { ConfirmModal } from "../common/ConfirmModal";

interface WaitingRoomProps {
  currentUser: AppUser;
  users: AppUser[];
  patients: Patient[];
  encounters: Encounter[];
  appointments: Appointment[];

  onAddToWaitingRoom: (
    patientId: number,
    doctorId: number,
    reason: string,
  ) => Promise<void>;
  onCancelEncounter: (encounterId: number) => Promise<void>;
  onStartEncounter: (encounterId: number) => Promise<void>;
}

export const WaitingRoom = ({
  currentUser,
  users,
  patients,
  encounters,
  appointments,
  onAddToWaitingRoom,
  onCancelEncounter,
  onStartEncounter,
}: WaitingRoomProps) => {
  const isDoctor = currentUser.role === "DOCTOR";
  const doctors = users.filter((u) => u.role === "DOCTOR");

  // State
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | "all">(
    isDoctor ? currentUser.id : "all",
  );

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedPatientForAdd, setSelectedPatientForAdd] = useState<
    number | null
  >(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [encounterToCancel, setEncounterToCancel] = useState<number | null>(
    null,
  );

  // Derived state: filter encounters based on selected doctor
  const activeEncounters = useMemo(() => {
    return encounters
      .filter((e) => {
        if (e.status === "cancelled" || e.status === "finished") return false;
        if (selectedDoctorId !== "all" && e.doctor_id !== selectedDoctorId)
          return false;
        return true;
      })
      .sort(
        (a, b) =>
          new Date(a.arrived_at).getTime() - new Date(b.arrived_at).getTime(),
      );
  }, [encounters, selectedDoctorId]);

  // Handlers
  const handleOpenAddModal = (patientId: number) => {
    setSelectedPatientForAdd(patientId);
    setShowAddModal(true);
  };

  const handleConfirmCancel = async () => {
    if (encounterToCancel) {
      await onCancelEncounter(encounterToCancel);
    }
    setCancelModalOpen(false);
    setEncounterToCancel(null);
  };

  const patientToAdd = patients.find((p) => p.id === selectedPatientForAdd);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-lg border border-border p-4 shadow-xs">
        <WaitingRoomHeader
          isDoctor={isDoctor}
          doctors={doctors}
          selectedDoctorId={selectedDoctorId}
          onDoctorSelect={setSelectedDoctorId}
        />

        <WaitingRoomSearch
          patients={patients}
          onOpenAddModal={handleOpenAddModal}
        />
      </div>

      <WaitingRoomStatsChart
        encounters={encounters}
        appointments={appointments}
        patients={patients}
        selectedDoctorId={selectedDoctorId}
        doctors={doctors}
      />

      <WaitingRoomTable
        activeEncounters={activeEncounters}
        patients={patients}
        users={users}
        currentUser={currentUser}
        onStartEncounter={onStartEncounter}
        onOpenCancelModal={(encId) => {
          setEncounterToCancel(encId);
          setCancelModalOpen(true);
        }}
      />

      {showAddModal && patientToAdd && (
        <AddPatientModal
          patient={patientToAdd}
          doctors={doctors}
          onClose={() => setShowAddModal(false)}
          onConfirm={(docId, reason) => {
            onAddToWaitingRoom(patientToAdd.id, docId, reason);
            setShowAddModal(false);
          }}
        />
      )}

      <ConfirmModal
        isOpen={cancelModalOpen}
        title="Zrušiť zaradenie"
        message="Návšteva pacienta bude vyradená z dnešnej čakárne."
        confirmLabel="Vyradiť"
        cancelLabel="Ponechať"
        isDestructive={true}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelModalOpen(false)}
      />
    </div>
  );
};
