import { ApiError, apiGet, apiSend } from "@/lib/api";
import type { Appointment, Slot } from "@/types/common";

function toDayRange(date: string): { from: string; to: string } {
  const from = new Date(`${date}T00:00:00`);
  const to = new Date(from);
  to.setDate(to.getDate() + 1);
  return { from: from.toISOString(), to: to.toISOString() };
}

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

const defaultWriteMessages: Record<number, string> = {
  400: "Skontrolujte zadané údaje.",
  403: "Na túto akciu nemáte oprávnenie.",
  404: "Objednávka sa nenašla.",
  409: "Akciu sa nepodarilo vykonať.",
};

function translateWriteError(
  error: unknown,
  messageOverrides: Partial<Record<number, string>> = {},
): never {
  if (!(error instanceof ApiError)) {
    throw error;
  }

  const messages = { ...defaultWriteMessages, ...messageOverrides };
  throw new Error(
    messages[error.status] ?? "Akciu sa nepodarilo vykonať.",
  );
}

async function handleWrite<T>(
  request: Promise<T>,
  messageOverrides?: Partial<Record<number, string>>,
): Promise<T> {
  try {
    return await request;
  } catch (error) {
    translateWriteError(error, messageOverrides);
  }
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
    { 409: "Túto objednávku už nie je možné upraviť." },
  );
}

export function cancelAppointment(id: number): Promise<Appointment> {
  return handleWrite(
    apiSend<Appointment>("POST", `/api/v1/appointments/${id}/cancel`),
    { 409: "Túto objednávku už nie je možné zrušiť." },
  );
}

export function markAppointmentNoShow(id: number): Promise<Appointment> {
  return handleWrite(
    apiSend<Appointment>("POST", `/api/v1/appointments/${id}/no-show`),
    {
      400: "Nepríchod možno označiť až po začiatku termínu.",
      409: "Túto objednávku už nie je možné označiť ako nepríchod.",
    },
  );
}
