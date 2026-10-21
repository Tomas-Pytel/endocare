import type { Drug, ICD10 } from "@/types/common";
import { drugs as initialDrugs, icd10List as initialIcd10List } from "@/mock/data";

export async function getICD10List(): Promise<ICD10[]> {
  return [...initialIcd10List];
}

export async function getDrugs(): Promise<Drug[]> {
  return [...initialDrugs];
}
