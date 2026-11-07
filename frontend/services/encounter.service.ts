import { apiGet, apiSend, handleWrite } from "@/lib/api";
import type { Encounter } from "@/types/encounter";
import { toDayRange } from "@/utils/formatters";

export function getPatientEncounters(
  patientId: number,
): Promise<Encounter[]> {
  return apiGet<Encounter[]>(`/api/v1/patients/${patientId}/encounters`);
}

export interface CreateEncounterRequest {
  patient_id: number;
  doctor_id: number;
  appointment_id: number | null;
  reason: string | null;
}

export async function getEncountersForDay(
  date: string,
  doctorId?: number,
): Promise<Encounter[]> {
  const { from, to } = toDayRange(date);
  const query = new URLSearchParams({ from, to });
  if (doctorId !== undefined) {
    query.set("doctor_id", String(doctorId));
  }
  return apiGet<Encounter[]>(`/api/v1/encounters?${query.toString()}`);
}

export function createEncounter(
  data: CreateEncounterRequest,
): Promise<Encounter> {
  return handleWrite(apiSend<Encounter>("POST", "/api/v1/encounters", data), {
    400: "Skontrolujte pacienta, lekára alebo objednávku.",
    404: "Pacient alebo objednávka sa nenašli.",
    409: "Pacient už má neukončenú návštevu alebo objednávka už nie je aktívna.",
  });
}

export function startEncounter(id: number): Promise<Encounter> {
  return handleWrite(
    apiSend<Encounter>("POST", `/api/v1/encounters/${id}/start`),
    {
      404: "Návšteva sa nenašla.",
      409: "Vyšetrenie už bolo začaté alebo pacient nie je v čakárni.",
    },
  );
}

export function cancelEncounter(id: number): Promise<Encounter> {
  return handleWrite(
    apiSend<Encounter>("POST", `/api/v1/encounters/${id}/cancel`),
    {
      404: "Návšteva sa nenašla.",
      409: "Zaradenie už nemožno zrušiť.",
    },
  );
}
