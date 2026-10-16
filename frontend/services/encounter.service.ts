import type { Encounter } from "@/types/common";
import { encounters as initialEncounters } from "@/mock/data";

export async function getEncounters(): Promise<Encounter[]> {
  return [...initialEncounters];
}

export async function addEncounterToWaitingRoom(
  patientId: number,
  doctorId: number,
  reason: string,
): Promise<Encounter> {
  void patientId;
  void doctorId;
  void reason;
  throw new Error("Adding encounters to the waiting room is not implemented yet.");
}

export async function cancelEncounter(encounterId: number): Promise<void> {
  void encounterId;
  throw new Error("Cancelling encounters is not implemented yet.");
}

export async function startEncounter(encounterId: number): Promise<void> {
  void encounterId;
  throw new Error("Starting encounters is not implemented yet.");
}
