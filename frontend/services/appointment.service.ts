import { apiGet, apiSend, handleWrite } from "@/lib/api";
import type { Appointment, Slot } from "@/types/appointment";
import { toDayRange } from "@/utils/formatters";

export async function getSlotsForDay(
  doctorId: number,
  date: string,
): Promise<Slot[]> {
  const { from, to } = toDayRange(date);
  const query = new URLSearchParams({
    doctor_id: String(doctorId),
    from,
    to,
  });
  return apiGet<Slot[]>(`/api/v1/slots?${query.toString()}`);
}

export async function getAppointmentsForDay(
  date: string,
  doctorId?: number,
): Promise<Appointment[]> {
  const { from, to } = toDayRange(date);
  const query = new URLSearchParams({ from, to });
  if (doctorId !== undefined) {
    query.set("doctor_id", String(doctorId));
  }
  return apiGet<Appointment[]>(`/api/v1/appointments?${query.toString()}`);
}

export interface CreateAppointmentRequest {
  slot_id: number;
  patient_id: number;
  reason: string | null;
  note: string | null;
}

export interface UpdateAppointmentRequest {
  reason: string | null;
  note: string | null;
}

export function createAppointment(
  data: CreateAppointmentRequest,
): Promise<Appointment> {
  return handleWrite(
    apiSend<Appointment>("POST", "/api/v1/appointments", data),
    {
      400: "Termín už začal alebo údaje nie sú platné.",
      404: "Termín alebo pacient sa nenašiel.",
      409: "Tento termín už nie je voľný.",
    },
  );
}

export function updateAppointment(
  id: number,
  data: UpdateAppointmentRequest,
): Promise<Appointment> {
  return handleWrite(
    apiSend<Appointment>("PUT", `/api/v1/appointments/${id}`, data),
    {
      404: "Objednávka sa nenašla.",
      409: "Túto objednávku už nie je možné upraviť.",
    },
  );
}

export function cancelAppointment(id: number): Promise<Appointment> {
  return handleWrite(
    apiSend<Appointment>("POST", `/api/v1/appointments/${id}/cancel`),
    {
      404: "Objednávka sa nenašla.",
      409: "Túto objednávku už nie je možné zrušiť.",
    },
  );
}

export function markAppointmentNoShow(id: number): Promise<Appointment> {
  return handleWrite(
    apiSend<Appointment>("POST", `/api/v1/appointments/${id}/no-show`),
    {
      400: "Nepríchod možno označiť až po začiatku termínu.",
      404: "Objednávka sa nenašla.",
      409: "Túto objednávku už nie je možné označiť ako nepríchod.",
    },
  );
}
