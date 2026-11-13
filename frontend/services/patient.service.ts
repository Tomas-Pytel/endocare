import { ApiError, apiGet, apiSend } from "@/lib/api";
import type {
  ConsentScope,
  InsurerCode,
  Patient,
  PatientAddress,
  PatientListResponse,
} from "@/types/patient";

export interface PatientListQuery {
  search?: string;
  active?: boolean;
  insurerCode?: InsurerCode;
  page?: number;
  pageSize?: number;
}

export interface PatientRequest {
  given_name: string;
  family_name: string;
  birth_date: string;
  sex: Patient["sex"];
  birth_number: string | null;
  insurer_code: InsurerCode | null;
  phone: string | null;
  email: string | null;
  address: PatientAddress | null;
}

export interface CreatePatientRequest extends PatientRequest {
  consent_scopes: ConsentScope[];
}

export async function getPatients(
  query: PatientListQuery = {},
): Promise<PatientListResponse> {
  const params = new URLSearchParams();
  const search = query.search?.trim();
  if (search) {
    params.set("search", search);
  }
  if (query.active !== undefined) {
    params.set("active", String(query.active));
  }
  if (query.insurerCode !== undefined) {
    params.set("insurer_code", query.insurerCode);
  }
  if (query.page !== undefined) {
    params.set("page", String(query.page));
  }
  if (query.pageSize !== undefined) {
    params.set("page_size", String(query.pageSize));
  }

  const searchParams = params.toString();
  return apiGet<PatientListResponse>(
    `/api/v1/patients${searchParams ? `?${searchParams}` : ""}`,
  );
}

export async function getPatient(id: number): Promise<Patient> {
  return apiGet<Patient>(`/api/v1/patients/${id}`);
}

function translateWriteError(
  error: unknown,
  conflictMessage?: string,
  notFoundMessage?: string,
): never {
  if (!(error instanceof ApiError)) {
    throw error;
  }

  const messages: Record<number, string> = {
    400: "Skontrolujte zadané údaje.",
    403: "Na túto akciu nemáte oprávnenie.",
    404: notFoundMessage ?? "Pacient sa nenašiel.",
    409: conflictMessage ?? "Akciu sa nepodarilo vykonať.",
  };
  throw new Error(messages[error.status] ?? "Akciu sa nepodarilo vykonať.");
}

async function handleWrite<T>(
  request: Promise<T>,
  conflictMessage?: string,
  notFoundMessage?: string,
): Promise<T> {
  try {
    return await request;
  } catch (error) {
    translateWriteError(error, conflictMessage, notFoundMessage);
  }
}

export function createPatient(data: CreatePatientRequest): Promise<Patient> {
  return handleWrite(
    apiSend<Patient>("POST", "/api/v1/patients", data),
    "Pacient s týmto rodným číslom už existuje.",
  );
}

export function updatePatient(
  id: number,
  data: PatientRequest,
): Promise<Patient> {
  return handleWrite(
    apiSend<Patient>("PUT", `/api/v1/patients/${id}`, data),
    "Pacient s týmto rodným číslom už existuje.",
  );
}

export function grantPatientConsent(
  id: number,
  scope: ConsentScope,
): Promise<Patient> {
  return handleWrite(
    apiSend<Patient>("POST", `/api/v1/patients/${id}/consents`, { scope }),
    "Tento súhlas je už udelený.",
  );
}

export function withdrawPatientConsent(
  id: number,
  scope: ConsentScope,
): Promise<Patient> {
  return handleWrite(
    apiSend<Patient>(
      "POST",
      `/api/v1/patients/${id}/consents/${scope}/withdraw`,
    ),
    undefined,
    "Súhlas sa nenašiel alebo už bol odvolaný.",
  );
}
