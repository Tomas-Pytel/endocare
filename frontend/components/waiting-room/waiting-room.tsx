"use client";

import { useEffect, useMemo, useState } from "react";
import { AppUser, Doctor, Patient, Encounter, Appointment } from "@/types/common";
import { WaitingRoomHeader } from "@/components/waiting-room/waiting-room-header";
import { WaitingRoomSearch } from "@/components/waiting-room/waiting-room-search";
import { WaitingRoomTable } from "@/components/waiting-room/waiting-room-table";
import { AddPatientModal } from "@/components/waiting-room/add-patient-modal";
import { WaitingRoomStatsChart } from "@/components/waiting-room/waiting-room-stats-chart";
import { ConfirmModal } from "../common/confirm-modal";
import { getAppointmentsForDay } from "@/services/appointment.service";
import {
  cancelEncounter,
  createEncounter,
  getEncountersForDay,
  startEncounter,
} from "@/services/encounter.service";
import { getPatients } from "@/services/patient.service";
import { getCurrentUser, getDoctors } from "@/services/user.service";
import { signedUser } from "@/mock/data";
import { getLocalDateKey } from "@/utils/formatters";

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export const WaitingRoom = () => {
  const [currentUser, setCurrentUser] = useState<AppUser>(signedUser);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | "all">(
    "all",
  );

  useEffect(() => {
    let isActive = true;

    void Promise.all([
      getCurrentUser(),
      getDoctors(),
      getPatients(),
      getEncountersForDay(getLocalDateKey()),
      getAppointmentsForDay(getLocalDateKey()),
    ])
      .then(
        ([
          loadedCurrentUser,
          loadedDoctors,
          loadedPatients,
          loadedEncounters,
          loadedAppointments,
        ]) => {
          if (!isActive) return;
          setCurrentUser(loadedCurrentUser);
          setSelectedDoctorId(
            loadedCurrentUser.role === "DOCTOR" ? loadedCurrentUser.id : "all",
          );
          setDoctors(loadedDoctors);
          setPatients(loadedPatients);
          setEncounters(loadedEncounters);
          setAppointments(loadedAppointments);
        },
      )
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadError(
          getErrorMessage(error, "Nepodarilo sa načítať údaje čakárne."),
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [loadAttempt]);

  const refreshWaitingRoom = async () => {
    const [
      loadedCurrentUser,
      loadedDoctors,
      loadedPatients,
      loadedEncounters,
      loadedAppointments,
    ] = await Promise.all([
      getCurrentUser(),
      getDoctors(),
      getPatients(),
      getEncountersForDay(getLocalDateKey()),
      getAppointmentsForDay(getLocalDateKey()),
    ]);
    setCurrentUser(loadedCurrentUser);
    setDoctors(loadedDoctors);
    setPatients(loadedPatients);
    setEncounters(loadedEncounters);
    setAppointments(loadedAppointments);
  };

  const isDoctor = currentUser?.role === "DOCTOR";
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

  const handleAddToWaitingRoom = async (
    patientId: number,
    doctorId: number,
    reason: string,
  ) => {
    setActionError(null);
    try {
      await createEncounter({
        patient_id: patientId,
        doctor_id: doctorId,
        appointment_id: null,
        reason,
      });
      await refreshWaitingRoom();
      setShowAddModal(false);
      setSelectedPatientForAdd(null);
    } catch (error) {
      setActionError(
        getErrorMessage(error, "Pacienta sa nepodarilo zaradiť do čakárne."),
      );
    }
  };

  const handleConfirmCancel = async () => {
    if (encounterToCancel === null) return;

    setActionError(null);
    try {
      await cancelEncounter(encounterToCancel);
      await refreshWaitingRoom();
      setCancelModalOpen(false);
      setEncounterToCancel(null);
    } catch (error) {
      setActionError(
        getErrorMessage(error, "Zaradenie pacienta sa nepodarilo zrušiť."),
      );
    }
  };

  const handleStartEncounter = async (encounterId: number) => {
    setActionError(null);
    try {
      await startEncounter(encounterId);
      await refreshWaitingRoom();
    } catch (error) {
      setActionError(getErrorMessage(error, "Vyšetrenie sa nepodarilo začať."));
    }
  };

  const patientToAdd = patients.find((p) => p.id === selectedPatientForAdd);

  if (isLoading) {
    return <p role="status">Načítavam čakáreň…</p>;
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
      {actionError && (
        <p
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-danger"
        >
          {actionError}
        </p>
      )}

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
        doctors={doctors}
        currentUser={currentUser}
        onStartEncounter={(encId) => void handleStartEncounter(encId)}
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
          onConfirm={(docId, reason) =>
            void handleAddToWaitingRoom(patientToAdd.id, docId, reason)
          }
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
