"use client";

import { useEffect, useMemo, useState } from "react";
import { Patient } from "@/types/patient";
import { Doctor } from "@/types/user";
import { Encounter } from "@/types/encounter";
import { Appointment } from "@/types/appointment";
import { useSessionUser } from "@/components/common/auth-gate";
import { WaitingRoomHeader } from "@/components/waiting-room/waiting-room-header";
import { WaitingRoomSearch } from "@/components/waiting-room/waiting-room-search";
import { WaitingRoomTable } from "@/components/waiting-room/waiting-room-table";
import { AddPatientModal } from "@/components/waiting-room/add-patient-modal";
import { WaitingRoomStatsChart } from "@/components/waiting-room/waiting-room-stats-chart";
import { ConfirmModal } from "../common/confirm-modal";
import { getAppointmentsForDay } from "@/services/appointment.service";
import {
  cancelEncounter,
  getEncountersForDay,
  startEncounter,
} from "@/services/encounter.service";
import { getPatients } from "@/services/patient.service";
import { getDoctors } from "@/services/user.service";
import { getLocalDateKey } from "@/utils/formatters";

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export const WaitingRoom = () => {
  const sessionUser = useSessionUser();
  const isDoctor = sessionUser.role === "DOCTOR";
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | "all">(
    () => (isDoctor ? Number(sessionUser.id) : "all"),
  );

  useEffect(() => {
    let isActive = true;

    void Promise.all([
      getDoctors(),
      getPatients(),
      getEncountersForDay(getLocalDateKey()),
      getAppointmentsForDay(getLocalDateKey()),
    ])
      .then(
        ([
          loadedDoctors,
          loadedPatients,
          loadedEncounters,
          loadedAppointments,
        ]) => {
          if (!isActive) return;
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
      loadedDoctors,
      loadedPatients,
      loadedEncounters,
      loadedAppointments,
    ] = await Promise.all([
      getDoctors(),
      getPatients(),
      getEncountersForDay(getLocalDateKey()),
      getAppointmentsForDay(getLocalDateKey()),
    ]);
    setDoctors(loadedDoctors);
    setPatients(loadedPatients);
    setEncounters(loadedEncounters);
    setAppointments(loadedAppointments);
  };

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

  const handleEncounterAdded = async () => {
    setActionError(null);
    setShowAddModal(false);
    setSelectedPatientForAdd(null);
    try {
      await refreshWaitingRoom();
    } catch {
      setActionError(
        "Pacient bol zaradený, ale čakáreň sa nepodarilo obnoviť.",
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

  const handleStartEncounter = async (
    encounterId: number,
  ): Promise<boolean> => {
    setActionError(null);
    try {
      await startEncounter(encounterId);
      return true;
    } catch (error) {
      setActionError(getErrorMessage(error, "Vyšetrenie sa nepodarilo začať."));
      try {
        await refreshWaitingRoom();
      } catch {
        // Obnovenie je len doplnkové – ponechá sa pôvodná chybová hláška.
      }
      return false;
    }
  };

  const patientToAdd = patients.find((p) => p.id === selectedPatientForAdd);
  const appointmentToLink = patientToAdd
    ? (appointments.find(
        (appointment) =>
          appointment.patient_id === patientToAdd.id &&
          appointment.status === "booked",
      ) ?? null)
    : null;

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

        {!isDoctor && (
          <WaitingRoomSearch
            patients={patients}
            onOpenAddModal={handleOpenAddModal}
          />
        )}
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
        role={sessionUser.role}
        currentUserId={Number(sessionUser.id)}
        onStartEncounter={handleStartEncounter}
        onOpenCancelModal={(encId) => {
          setEncounterToCancel(encId);
          setCancelModalOpen(true);
        }}
      />

      {!isDoctor && showAddModal && patientToAdd && (
        <AddPatientModal
          patient={patientToAdd}
          doctors={doctors}
          appointment={appointmentToLink}
          onClose={() => setShowAddModal(false)}
          onAdded={handleEncounterAdded}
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
