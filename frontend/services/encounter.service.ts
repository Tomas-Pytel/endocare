import type { Encounter } from "@/types/common";
import { encounters as initialEncounters } from "@/mock/data";

let encounters = [...initialEncounters];

export async function getEncounters(): Promise<Encounter[]> {
  return [...encounters];
}

export async function finishEncounter(encounterId: number): Promise<Encounter> {
  const encounter = encounters.find((item) => item.id === encounterId);
  if (!encounter) {
    throw new Error("Návšteva pacienta sa nenašla.");
  }
  if (encounter.status !== "arrived" && encounter.status !== "in_progress") {
    throw new Error("Návšteva pacienta už nie je aktívna.");
  }

  const finishedEncounter: Encounter = {
    ...encounter,
    status: "finished",
    ended_at: new Date().toISOString(),
  };
  encounters = encounters.map((item) =>
    item.id === encounterId ? finishedEncounter : item,
  );
  return finishedEncounter;
}

export async function addEncounterToWaitingRoom(
  patientId: number,
  doctorId: number,
  reason: string,
): Promise<Encounter> {
  void patientId;
  void doctorId;
  void reason;
  throw new Error(
    "Adding encounters to the waiting room is not implemented yet.",
  );
}

export async function cancelEncounter(encounterId: number): Promise<void> {
  void encounterId;
  throw new Error("Cancelling encounters is not implemented yet.");
}

export async function startEncounter(encounterId: number): Promise<void> {
  void encounterId;
  throw new Error("Starting encounters is not implemented yet.");
}
