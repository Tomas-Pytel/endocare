import type { Drug, ICD10 } from "@/types/reference-data";
import { apiGet } from "@/lib/api";

export async function getICD10List(): Promise<ICD10[]> {
  return apiGet<ICD10[]>("/api/v1/icd10");
}

export async function getDrugs(): Promise<Drug[]> {
  return apiGet<Drug[]>("/api/v1/drugs");
}
