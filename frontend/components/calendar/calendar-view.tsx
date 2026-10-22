"use client";

import { useEffect, useMemo, useState } from "react";
import type { Appointment, Patient, Slot } from "@/types/common";
import { formatDate } from "@/utils/formatters";
import { CalendarHeader } from "@/components/calendar/calendar-header";
import { MonthCalendar } from "@/components/calendar/month-calendar";
import { DaySlots } from "@/components/calendar/day-slots";
import { BookingDialog } from "@/components/calendar/booking-dialog";
import { AppointmentDialogs } from "@/components/calendar/appointment-dialog";
import {
  bookCalendarSlot,
  cancelCalendarAppointment,
  getCalendarData,
  getCalendarSlots,
  markCalendarAppointmentNoShow,
  type CalendarData,
} from "@/services/calendar.service";

const EMPTY_PATIENTS: Patient[] = [];

export const CalendarView = () => {
  const [calendarData, setCalendarData] = useState<CalendarData | null>(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState<number>(1);
  const [selectedDaySlots, setSelectedDaySlots] = useState<Slot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [slotsRefresh, setSlotsRefresh] = useState(0);
  const [currentYear, setCurrentYear] = useState<number>(2026);
  const [currentMonth, setCurrentMonth] = useState<number>(9);
  const [selectedDate, setSelectedDate] = useState<string>("2026-10-02");
  const [bookingSlot, setBookingSlot] = useState<Slot | null>(null);
  const [patientSearch, setPatientSearch] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(
    null,
  );
  const [bookingReason, setBookingReason] = useState("");
  const [bookingNote, setBookingNote] = useState("");
  const [bookingError, setBookingError] = useState("");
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

    void getCalendarData()
      .then((data) => {
        if (!isActive) return;
        setCalendarData(data);
        const doctors = data.users.filter((user) => user.role === "DOCTOR");
        setSelectedDoctorId(
          data.currentUser.role === "DOCTOR"
            ? data.currentUser.id
            : doctors[0]?.id || 1,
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
  }, [loadAttempt]);

  useEffect(() => {
    let isActive = true;

    void getCalendarSlots(selectedDate, selectedDoctorId)
      .then((slots) => {
        if (isActive) setSelectedDaySlots(slots);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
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

  const users = calendarData?.users ?? [];
  const patients = calendarData?.patients ?? EMPTY_PATIENTS;
  const appointments = calendarData?.appointments ?? [];
  const doctors = users.filter((user) => user.role === "DOCTOR");

  const selectedDoctor = users.find((user) => user.id === selectedDoctorId);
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

  const searchedPatients = useMemo(() => {
    if (!patientSearch.trim()) return [];
    const query = patientSearch.toLowerCase();
    return patients.filter(
      (patient) =>
        patient.active &&
        (patient.family_name.toLowerCase().includes(query) ||
          patient.given_name.toLowerCase().includes(query) ||
          patient.rc?.includes(query) ||
          patient.phone?.includes(query) ||
          formatDate(patient.birth_date).toLowerCase().includes(query)),
    );
  }, [patientSearch, patients]);

  const handleOpenSlot = (slot: Slot) => {
    if (slot.status === "blocked") return;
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
    setPatientSearch("");
    setSelectedPatientId(null);
    setBookingReason("");
    setBookingNote("");
    setBookingError("");
  };

  const refreshCalendarData = async () => {
    const data = await getCalendarData();
    setCalendarData(data);
    setSlotsRefresh((refresh) => refresh + 1);
  };

  const handleConfirmBooking = async () => {
    if (!bookingSlot) return;
    if (!selectedPatientId) {
      setBookingError("Vyberte pacienta pre rezerváciu.");
      return;
    }

    setActionError(null);
    try {
      await bookCalendarSlot(
        bookingSlot.id,
        selectedPatientId,
        bookingReason || "Kontrola",
        bookingNote || undefined,
      );
      await refreshCalendarData();
      setBookingSlot(null);
    } catch (error) {
      setBookingError(
        error instanceof Error ? error.message : "Termín sa nepodarilo rezervovať.",
      );
    }
  };

  const cancelAppointment = async (appointmentId: number, reason: string) => {
    setActionError(null);
    try {
      await cancelCalendarAppointment(appointmentId, reason);
      await refreshCalendarData();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Termín sa nepodarilo zrušiť.",
      );
    }
  };

  const markAppointmentNoShow = async (appointmentId: number) => {
    setActionError(null);
    try {
      await markCalendarAppointmentNoShow(appointmentId);
      await refreshCalendarData();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Nepríchod pacienta sa nepodarilo zaznamenať.",
      );
    }
  };

  const freeSlotsCount = selectedDaySlots.filter(
    (slot) => slot.status === "free",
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

  if (loadError || !calendarData) {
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
        setSelectedDoctorId={setSelectedDoctorId}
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
        setSelectedDate={setSelectedDate}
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
          bookingSlot={bookingSlot}
          selectedDate={selectedDate}
          bookingError={bookingError}
          patientSearch={patientSearch}
          searchedPatients={searchedPatients}
          selectedPatientId={selectedPatientId}
          bookingReason={bookingReason}
          bookingNote={bookingNote}
          setBookingSlot={setBookingSlot}
          setPatientSearch={setPatientSearch}
          setSelectedPatientId={setSelectedPatientId}
          setBookingReason={setBookingReason}
          setBookingNote={setBookingNote}
          handleConfirmBooking={handleConfirmBooking}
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
      />
    </div>
  );
};
