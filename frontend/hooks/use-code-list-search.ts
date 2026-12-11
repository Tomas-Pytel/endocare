import { useEffect, useState } from "react";
import {
  searchDrugs,
  searchIcd10,
} from "@/services/reference-data.service";
import type { Drug, ICD10 } from "@/types/reference-data";

export const CODE_LIST_SEARCH_MIN_LENGTH = 2;
export const CODE_LIST_SEARCH_LIMIT = 20;

export interface CodeListSearchResult<T> {
  items: T[];
  error: string | null;
}

function useCodeListSearch<T>(
  query: string,
  search: (text: string) => Promise<T[]>,
  errorMessage: string,
): CodeListSearchResult<T> | null {
  const trimmedQuery = query.trim();
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchState, setSearchState] = useState<
    (CodeListSearchResult<T> & { key: string }) | null
  >(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(trimmedQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [trimmedQuery]);

  useEffect(() => {
    if (debouncedQuery.length < CODE_LIST_SEARCH_MIN_LENGTH) return;

    let isActive = true;
    void search(debouncedQuery)
      .then((items) => {
        if (!isActive) return;
        setSearchState({ key: debouncedQuery, items, error: null });
      })
      .catch(() => {
        if (!isActive) return;
        setSearchState({
          key: debouncedQuery,
          items: [],
          error: errorMessage,
        });
      });

    return () => {
      isActive = false;
    };
  }, [debouncedQuery, errorMessage, search]);

  return searchState?.key === trimmedQuery ? searchState : null;
}

export function useIcd10Search(query: string): CodeListSearchResult<ICD10> | null {
  return useCodeListSearch(
    query,
    searchIcd10,
    "Diagnózy sa nepodarilo vyhľadať.",
  );
}

export function useDrugSearch(query: string): CodeListSearchResult<Drug> | null {
  return useCodeListSearch(query, searchDrugs, "Lieky sa nepodarilo vyhľadať.");
}
