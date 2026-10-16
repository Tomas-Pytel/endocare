import { Patient } from "@/types/common";
import { patients as initialPatients } from "@/mock/data";

export type PatientData = Omit<Patient, "id">;

export async function getPatients(): Promise<Patient[]> {
  return [...initialPatients];
}

export async function createPatient(patientData: PatientData): Promise<Patient> {
  void patientData;
  throw new Error("Patient API is not implemented yet.");
}

export async function updatePatient(
  id: number,
  patientData: Partial<Patient>,
): Promise<Patient> {
  void id;
  void patientData;
  throw new Error("Patient API is not implemented yet.");
}

export async function setPatientConsent(
  patientId: number,
  consentKey: keyof Patient["consents"],
  granted: boolean,
): Promise<Patient> {
  void patientId;
  void consentKey;
  void granted;
  throw new Error("Patient consent API is not implemented yet.");
}
