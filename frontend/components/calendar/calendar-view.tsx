"use client";

import { useEffect, useMemo, useState } from "react";
import type { Patient } from "@/types/patient";
import type { Doctor } from "@/types/user";
import type { Appointment, Slot } from "@/types/appointment";
import { getLocalDateKey } from "@/utils/formatters";
import { CalendarHeader } from "@/components/calendar/calendar-header";
import { MonthCalendar } from "@/components/calendar/month-calendar";
import { DaySlots } from "@/components/calendar/day-slots";
import { BookingDialog } from "@/components/calendar/booking-dialog";
import { AppointmentDialogs } from "@/components/calendar/appointment-dialog";
import {
  cancelAppointment as cancelAppointmentRequest,
  getAppointmentsForDay,
  getSlotsForDay,
  markAppointmentNoShow as markAppointmentNoShowRequest,
} from "@/services/appointment.service";
import { getPatients } from "@/services/patient.service";
import { getDoctors } from "@/services/user.service";
import { useSessionUser } from "@/components/common/auth-gate";

export const CalendarView = () => {
  const sessionUser = useSessionUser();
  const [today] = useState(() => new Date());
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(null);
  const [selectedDaySlots, setSelectedDaySlots] = useState<Slot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [slotsRefresh, setSlotsRefresh] = useState(0);
  const [currentYear, setCurrentYear] = useState<number>(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getLocalDateKey(today),
  );
  const [bookingSlot, setBookingSlot] = useState<Slot | null>(null);
  const [activeAppointment, setActiveAppointment] = useState<{
    appointment: Appointment;
    slot: Slot;
    patient: Patient;
  } | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [appointmentToCancel, setAppointmentToCancel] = useState<number | null>(
    null,
  );

  useEffect(() => {
    let isActive = true;

    void Promise.all([getDoctors(), getPatients()])
      .then(([loadedDoctors, loadedPatients]) => {
        if (!isActive) return;
        setDoctors(loadedDoctors);
        setPatients(loadedPatients);
        setSelectedDoctorId(
          sessionUser.role === "DOCTOR"
            ? Number(sessionUser.id)
            : loadedDoctors[0]?.id ?? null,
        );
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Nepodarilo sa načítať údaje kalendára.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [loadAttempt, sessionUser.id, sessionUser.role]);

  useEffect(() => {
    if (selectedDoctorId === null) return;

    let isActive = true;

    void Promise.all([
      getSlotsForDay(selectedDoctorId, selectedDate),
      getAppointmentsForDay(selectedDate, selectedDoctorId),
    ])
      .then(([slots, dayAppointments]) => {
        if (!isActive) return;
        setSelectedDaySlots(slots);
        setAppointments(dayAppointments);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setSelectedDaySlots([]);
        setAppointments([]);
        setActionError(
          error instanceof Error
            ? error.message
            : "Nepodarilo sa načítať termíny.",
        );
      });

    return () => {
      isActive = false;
    };
  }, [selectedDate, selectedDoctorId, slotsRefresh]);

  const selectedDoctor = doctors.find(
    (doctor) => doctor.id === selectedDoctorId,
  );
  const monthNames = [
    "Január",
    "Február",
    "Marec",
    "Apríl",
    "Máj",
    "Jún",
    "Júl",
    "August",
    "September",
    "Október",
    "November",
    "December",
  ];
  const dayNames = ["Po", "Ut", "St", "Št", "Pia", "So", "Ne"];

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((year) => year - 1);
    } else {
      setCurrentMonth((month) => month - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((year) => year + 1);
    } else {
      setCurrentMonth((month) => month + 1);
    }
  };

  const handleSelectDate = (date: string) => {
    setActionError(null);
    setSelectedDate(date);
  };

  const handleSelectDoctor = (id: number) => {
    setActionError(null);
    setSelectedDoctorId(id);
  };

  const calendarDays = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const totalDays = lastDay.getDate();
    const firstDayIndex = (firstDay.getDay() + 6) % 7;
    const days: {
      dateStr: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isWeekend: boolean;
    }[] = [];
    const prevMonthLastDay = new Date(currentYear, currentMonth, 0).getDate();

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const day = prevMonthLastDay - i;
      const prevMonthIndex = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      const dateStr = `${prevYear}-${String(prevMonthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      days.push({
        dateStr,
        dayNumber: day,
        isCurrentMonth: false,
        isWeekend: false,
      });
    }

    for (let day = 1; day <= totalDays; day++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const dayOfWeek =
        (new Date(currentYear, currentMonth, day).getDay() + 6) % 7;
      days.push({
        dateStr,
        dayNumber: day,
        isCurrentMonth: true,
        isWeekend: dayOfWeek === 5 || dayOfWeek === 6,
      });
    }

    const remaining = (7 - (days.length % 7)) % 7;
    for (let day = 1; day <= remaining; day++) {
      const nextMonthIndex = currentMonth === 11 ? 0 : currentMonth + 1;
      const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
      const dateStr = `${nextYear}-${String(nextMonthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      days.push({
        dateStr,
        dayNumber: day,
        isCurrentMonth: false,
        isWeekend: false,
      });
    }

    return days;
  }, [currentYear, currentMonth]);

  const handleOpenSlot = (slot: Slot) => {
    if (slot.status === "blocked") return;
    if (
      slot.status === "free" &&
      new Date(slot.start_at).getTime() <= new Date().getTime()
    ) {
      return;
    }
    if (slot.status === "busy") {
      const appointment = appointments.find(
        (item) => item.slot_id === slot.id && item.status !== "cancelled",
      );
      if (appointment) {
        const patient = patients.find(
          (item) => item.id === appointment.patient_id,
        );
        if (patient) setActiveAppointment({ appointment, slot, patient });
      }
      return;
    }

    setBookingSlot(slot);
  };

  const cancelAppointment = async (appointmentId: number) => {
    setActionError(null);
    try {
      await cancelAppointmentRequest(appointmentId);
      setSlotsRefresh((refresh) => refresh + 1);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Termín sa nepodarilo zrušiť.",
      );
      setSlotsRefresh((refresh) => refresh + 1);
    }
  };

  const markAppointmentNoShow = async (appointmentId: number) => {
    setActionError(null);
    try {
      await markAppointmentNoShowRequest(appointmentId);
      setSlotsRefresh((refresh) => refresh + 1);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Nepríchod pacienta sa nepodarilo zaznamenať.",
      );
      setSlotsRefresh((refresh) => refresh + 1);
    }
  };

  const freeSlotsCount = selectedDaySlots.filter(
    (slot) =>
      slot.status === "free" &&
      new Date(slot.start_at).getTime() > new Date().getTime(),
  ).length;
  const busySlotsCount = selectedDaySlots.filter(
    (slot) => slot.status === "busy",
  ).length;
  const dayOfWeek =
    (new Date(`${selectedDate}T00:00:00`).getDay() + 6) % 7;
  const isSelectedWeekend = dayOfWeek === 5 || dayOfWeek === 6;

  if (isLoading) {
    return <p role="status">Načítavam kalendár…</p>;
  }

  if (loadError) {
    return (
      <div className="space-y-3" role="alert">
        <p>{loadError ?? "Nepodarilo sa načítať údaje kalendára."}</p>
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

  if (doctors.length === 0) {
    return <p>Nie sú dostupní žiadni lekári.</p>;
  }

  return (
    <div className="space-y-6">
      {actionError && (
        <p
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-danger"
        >
          {actionError}
        </p>
      )}
      <CalendarHeader
        doctors={doctors}
        selectedDoctorId={selectedDoctorId}
        onSelectDoctor={handleSelectDoctor}
      />
      <MonthCalendar
        monthNames={monthNames}
        dayNames={dayNames}
        currentMonth={currentMonth}
        currentYear={currentYear}
        selectedDate={selectedDate}
        calendarDays={calendarDays}
        handlePrevMonth={handlePrevMonth}
        handleNextMonth={handleNextMonth}
        setCurrentMonth={setCurrentMonth}
        setCurrentYear={setCurrentYear}
        onSelectDate={handleSelectDate}
      />
      <DaySlots
        selectedDate={selectedDate}
        selectedDoctor={selectedDoctor}
        selectedDaySlots={selectedDaySlots}
        appointments={appointments}
        patients={patients}
        freeSlotsCount={freeSlotsCount}
        busySlotsCount={busySlotsCount}
        isSelectedWeekend={isSelectedWeekend}
        handleOpenSlot={handleOpenSlot}
      />
      {bookingSlot && (
        <BookingDialog
          slot={bookingSlot}
          selectedDate={selectedDate}
          patients={patients}
          onClose={() => setBookingSlot(null)}
          onBooked={() => {
            setActionError(null);
            setBookingSlot(null);
            setSlotsRefresh((refresh) => refresh + 1);
          }}
        />
      )}
      <AppointmentDialogs
        activeAppointment={activeAppointment}
        cancelModalOpen={cancelModalOpen}
        appointmentToCancel={appointmentToCancel}
        markAppointmentNoShow={markAppointmentNoShow}
        cancelAppointment={cancelAppointment}
        setActiveAppointment={setActiveAppointment}
        setAppointmentToCancel={setAppointmentToCancel}
        setCancelModalOpen={setCancelModalOpen}
        onAppointmentUpdated={() => {
          setActionError(null);
          setSlotsRefresh((refresh) => refresh + 1);
        }}
      />
    </div>
  );
};
