import type {
  LabOrder,
  LabOrderPriority,
  ObservationCode,
} from "@/types/common";
import { apiGet, apiSend, handleWrite } from "@/lib/api";

export interface CreateLabOrderInput {
  encounter_id: number;
  code_ids: number[];
  priority: LabOrderPriority;
  fasting: boolean;
}

// Dočasný mock – nahradí modul 9
export async function getLabOrders(): Promise<LabOrder[]> {
  return [];
}

export function getPatientLabOrders(patientId: number): Promise<LabOrder[]> {
  const query = new URLSearchParams({ patient_id: String(patientId) });
  return apiGet<LabOrder[]>(`/api/v1/lab-orders?${query.toString()}`);
}

export async function getActiveLabOrders(): Promise<LabOrder[]> {
  return apiGet<LabOrder[]>("/api/v1/lab-orders?status=active");
}

export async function getObservationCodes(): Promise<ObservationCode[]> {
  return apiGet<ObservationCode[]>("/api/v1/observation-codes");
}

export async function createLabOrder(
  input: CreateLabOrderInput,
): Promise<LabOrder> {
  return handleWrite(
    apiSend<LabOrder>("POST", "/api/v1/lab-orders", input),
    {
      400: "Skontrolujte údaje laboratórnej žiadanky.",
      404: "Návšteva alebo laboratórne vyšetrenie sa nenašli.",
      409: "Laboratórnu žiadanku už nemožno vytvoriť.",
    },
  );
}

export async function collectSpecimen(
  orderId: number,
  barcode: string,
): Promise<LabOrder> {
  const normalizedBarcode = barcode.trim();
  if (!normalizedBarcode) {
    throw new Error("Čiarový kód skúmavky je povinný.");
  }

  return handleWrite(
    apiSend<LabOrder>("POST", `/api/v1/lab-orders/${orderId}/collect`, {
      specimen_barcode: normalizedBarcode,
    }),
    {
      400: "Skontrolujte čiarový kód skúmavky.",
      404: "Laboratórna žiadanka sa nenašla.",
      409: "Odber tejto žiadanky už nemožno potvrdiť.",
    },
  );
}
