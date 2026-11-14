import type { Drug, ICD10 } from "@/types/reference-data";
import { apiGet } from "@/lib/api";

export async function searchIcd10(
  search: string,
  limit = 20,
): Promise<ICD10[]> {
  const params = new URLSearchParams();
  params.set("search", search.trim());
  params.set("limit", String(limit));
  return apiGet<ICD10[]>(`/api/v1/icd10?${params.toString()}`);
}

export async function searchDrugs(
  search: string,
  limit = 20,
): Promise<Drug[]> {
  const params = new URLSearchParams();
  params.set("search", search.trim());
  params.set("limit", String(limit));
  return apiGet<Drug[]>(`/api/v1/drugs?${params.toString()}`);
}
