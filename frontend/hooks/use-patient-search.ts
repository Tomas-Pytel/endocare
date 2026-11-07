import { useEffect, useState } from "react";
import { getPatients } from "@/services/patient.service";
import type { Patient } from "@/types/patient";

export const PATIENT_SEARCH_MIN_LENGTH = 2;

export interface PatientSearchResult {
  items: Patient[];
  total_count: number;
  error: string | null;
}

// null znamená, že pre aktuálny text ešte nie je výsledok (debounce alebo načítavanie).
export function usePatientSearch(
  query: string,
  active?: boolean,
): PatientSearchResult | null {
  const trimmedQuery = query.trim();
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchState, setSearchState] = useState<
    (PatientSearchResult & { key: string }) | null
  >(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(trimmedQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [trimmedQuery]);

  useEffect(() => {
    if (debouncedSearch.length < PATIENT_SEARCH_MIN_LENGTH) return;

    let isActive = true;
    const key = `${active}|${debouncedSearch}`;

    void getPatients({ search: debouncedSearch, active, pageSize: 10 })
      .then((response) => {
        if (!isActive) return;
        setSearchState({
          key,
          items: response.items,
          total_count: response.total_count,
          error: null,
        });
      })
      .catch(() => {
        if (!isActive) return;
        setSearchState({
          key,
          items: [],
          total_count: 0,
          error: "Pacientov sa nepodarilo vyhľadať.",
        });
      });

    return () => {
      isActive = false;
    };
  }, [debouncedSearch, active]);

  return searchState?.key === `${active}|${trimmedQuery}` ? searchState : null;
}
