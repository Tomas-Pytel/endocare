import { ApiError, apiGet, apiSend } from "@/lib/api";
import type {
  ConsentScope,
  InsurerCode,
  Patient,
  PatientAddress,
} from "@/types/common";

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

export async function getPatients(): Promise<Patient[]> {
  return apiGet<Patient[]>("/api/v1/patients");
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
