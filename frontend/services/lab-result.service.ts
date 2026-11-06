import type {
  Observation,
  ReferenceRange,
  VitalObservation,
} from "@/types/common";
import { apiGet, apiSend, handleWrite } from "@/lib/api";

export interface LabResultInput {
  code_id: number;
  value_num: number;
}

export async function getReferenceRanges(): Promise<ReferenceRange[]> {
  return apiGet<ReferenceRange[]>("/api/v1/reference-ranges");
}

export async function getPatientLabObservations(
  patientId: number,
): Promise<VitalObservation[]> {
  return apiGet<VitalObservation[]>(
    `/api/v1/patients/${patientId}/observations?category=laboratory`,
  );
}

// Dočasný mock – nahradí modul 8/9
export async function getLabObservations(): Promise<Observation[]> {
  return [];
}

export async function submitLabResults(
  orderId: number,
  items: LabResultInput[],
): Promise<Observation[]> {
  return handleWrite(
    apiSend<Observation[]>(
      "POST",
      `/api/v1/lab-orders/${orderId}/results`,
      { items },
    ),
    {
      400: "Skontrolujte zadané laboratórne výsledky.",
      404: "Laboratórna žiadanka alebo analyt sa nenašli.",
      409: "Výsledky k tejto žiadanke už nemožno zadať.",
    },
  );
}
