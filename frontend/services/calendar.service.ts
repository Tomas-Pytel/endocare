import {
  appointments as initialAppointments,
  patients,
  signedUser,
  users,
} from "@/mock/data";
import type { Appointment, Patient, Slot, AppUser } from "@/types/common";

export interface CalendarData {
  currentUser: AppUser;
  users: AppUser[];
  patients: Patient[];
  appointments: Appointment[];
}

let calendarAppointments = [...initialAppointments];

export async function getCalendarData(): Promise<CalendarData> {
  return {
    currentUser: signedUser,
    users,
    patients,
    appointments: [...calendarAppointments],
  };
}

export async function getCalendarSlots(
  selectedDate: string,
  doctorId: number,
): Promise<Slot[]> {
  const date = new Date(`${selectedDate}T00:00:00`);
  const dayOfWeek = (date.getDay() + 6) % 7;
  if (dayOfWeek === 5 || dayOfWeek === 6) return [];

  const defaultTimes = [
    { start: "08:00", end: "08:30", status: "free" as const },
    { start: "08:30", end: "09:00", status: "free" as const },
    { start: "09:00", end: "09:30", status: "free" as const },
    { start: "09:30", end: "10:00", status: "free" as const },
    { start: "10:00", end: "10:30", status: "free" as const },
    { start: "10:30", end: "11:00", status: "blocked" as const },
    { start: "11:00", end: "11:30", status: "free" as const },
    { start: "11:30", end: "12:00", status: "free" as const },
    { start: "13:00", end: "13:30", status: "free" as const },
    { start: "13:30", end: "14:00", status: "free" as const },
  ];
  const dateKey = Number(selectedDate.replaceAll("-", ""));

  return defaultTimes.map((time, index) => {
    const id = dateKey * 100 + doctorId * 20 + index;
    const isBooked = calendarAppointments.some(
      (appointment) =>
        appointment.slot_id === id &&
        (appointment.status === "booked" || appointment.status === "arrived"),
    );

    return {
      id,
      doctor_id: doctorId,
      start_at: new Date(`${selectedDate}T${time.start}:00`).toISOString(),
      end_at: new Date(`${selectedDate}T${time.end}:00`).toISOString(),
      status: isBooked ? "busy" : time.status,
    };
  });
}

export async function bookCalendarSlot(
  slotId: number,
  patientId: number,
  reason: string,
  note?: string,
): Promise<void> {
  const appointmentExists = calendarAppointments.some(
    (appointment) =>
      appointment.slot_id === slotId &&
      (appointment.status === "booked" || appointment.status === "arrived"),
  );
  if (appointmentExists) {
    throw new Error("Tento termín už nie je voľný.");
  }

  const newAppointment: Appointment = {
    id:
      Math.max(...calendarAppointments.map((appointment) => appointment.id), 0) +
      1,
    patient_id: patientId,
    slot_id: slotId,
    booked_by_id: signedUser.id,
    status: "booked",
    reason,
    note,
    created_at: new Date().toISOString(),
  };
  calendarAppointments = [...calendarAppointments, newAppointment];
}

export async function cancelCalendarAppointment(
  appointmentId: number,
  reason: string,
): Promise<void> {
  const appointment = calendarAppointments.find(
    (item) => item.id === appointmentId,
  );
  if (!appointment) {
    throw new Error("Rezervovaný termín sa nenašiel.");
  }
  if (appointment.status !== "booked" && appointment.status !== "arrived") {
    throw new Error("Tento termín už nie je možné zrušiť.");
  }

  calendarAppointments = calendarAppointments.map((item) =>
    item.id === appointmentId
      ? { ...item, status: "cancelled", cancelled_reason: reason }
      : item,
  );
}

export async function markCalendarAppointmentNoShow(
  appointmentId: number,
): Promise<void> {
  const appointment = calendarAppointments.find(
    (item) => item.id === appointmentId,
  );
  if (!appointment) {
    throw new Error("Rezervovaný termín sa nenašiel.");
  }
  if (appointment.status !== "booked" && appointment.status !== "arrived") {
    throw new Error("Tento termín už nie je možné označiť ako nepríchod.");
  }

  calendarAppointments = calendarAppointments.map((item) =>
    item.id === appointmentId ? { ...item, status: "noshow" } : item,
  );
}
