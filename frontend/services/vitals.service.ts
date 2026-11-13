import { apiGet, apiSend, handleWrite } from "@/lib/api";
import type { VitalObservation } from "@/types/observation";

export async function recordVitals(
  encounterId: number,
  items: { code_id: number; value_num: number }[],
): Promise<VitalObservation[]> {
  return handleWrite(
    apiSend<VitalObservation[]>(
      "POST",
      `/api/v1/encounters/${encounterId}/vitals`,
      { items },
    ),
    {
      400: "Skontrolujte zadané hodnoty.",
      404: "Návšteva sa nenašla.",
      409: "Návšteva pacienta už nie je aktívna.",
    },
  );
}

export async function getPatientVitals(
  patientId: number,
): Promise<VitalObservation[]> {
  return apiGet<VitalObservation[]>(
    `/api/v1/patients/${patientId}/observations?category=vital-signs`,
  );
}
