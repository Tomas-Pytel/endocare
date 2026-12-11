import type {
  ClinicalDocument,
  ClinicalDocumentListResponse,
  PatientCondition,
  PatientMedicationRequest,
  SaveClinicalDocumentRequest,
} from "@/types/clinical-document";
import { apiGet, apiSend, handleWrite } from "@/lib/api";

export function getMyDocuments(
  query: { search?: string; page?: number; pageSize?: number } = {},
): Promise<ClinicalDocumentListResponse> {
  const params = new URLSearchParams();
  const search = query.search?.trim();
  if (search) {
    params.set("search", search);
  }
  if (query.page !== undefined) {
    params.set("page", String(query.page));
  }
  if (query.pageSize !== undefined) {
    params.set("page_size", String(query.pageSize));
  }

  const searchParams = params.toString();
  return apiGet<ClinicalDocumentListResponse>(
    `/api/v1/clinical-documents/mine${searchParams ? `?${searchParams}` : ""}`,
  );
}

export function getEncounterDocuments(
  encounterId: number,
): Promise<ClinicalDocument[]> {
  const query = new URLSearchParams({ encounter_id: String(encounterId) });
  return apiGet<ClinicalDocument[]>(
    `/api/v1/clinical-documents?${query.toString()}`,
  );
}

export function getPatientDocuments(
  patientId: number,
): Promise<ClinicalDocument[]> {
  const query = new URLSearchParams({ patient_id: String(patientId) });
  return apiGet<ClinicalDocument[]>(
    `/api/v1/clinical-documents?${query.toString()}`,
  );
}

export function saveClinicalDocumentDraft(
  encounterId: number,
  data: SaveClinicalDocumentRequest,
): Promise<ClinicalDocument> {
  return handleWrite(
    apiSend<ClinicalDocument>(
      "PUT",
      `/api/v1/encounters/${encounterId}/clinical-document`,
      data,
    ),
    {
      400: "Skontrolujte údaje vyšetrenia.",
      404: "Návšteva sa nenašla.",
      409: "Vyšetrenie už nie je aktívne alebo je uzavreté.",
    },
  );
}

export function finishExamination(
  encounterId: number,
  data: SaveClinicalDocumentRequest,
): Promise<ClinicalDocument> {
  return handleWrite(
    apiSend<ClinicalDocument>(
      "POST",
      `/api/v1/encounters/${encounterId}/finish`,
      data,
    ),
    {
      400: "Skontrolujte údaje vyšetrenia.",
      404: "Návšteva sa nenašla.",
      409: "Vyšetrenie už nie je aktívne alebo je uzavreté.",
    },
  );
}

export function addClinicalDocumentAmendment(
  documentId: number,
  note: string,
): Promise<ClinicalDocument> {
  return handleWrite(
    apiSend<ClinicalDocument>(
      "POST",
      `/api/v1/clinical-documents/${documentId}/amendments`,
      { note },
    ),
    {
      400: "Zadajte text dodatku.",
      404: "Dokument sa nenašiel.",
      409: "Dodatok možno pridať len k najnovšej uzavretej verzii.",
    },
  );
}

export function getPatientConditions(
  patientId: number,
): Promise<PatientCondition[]> {
  return apiGet<PatientCondition[]>(
    `/api/v1/patients/${patientId}/conditions`,
  );
}

export function getPatientMedicationRequests(
  patientId: number,
): Promise<PatientMedicationRequest[]> {
  return apiGet<PatientMedicationRequest[]>(
    `/api/v1/patients/${patientId}/medication-requests`,
  );
}
