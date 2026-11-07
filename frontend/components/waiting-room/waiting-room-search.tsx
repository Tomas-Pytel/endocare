"use client";

import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { getPatients } from "@/services/patient.service";
import type { Patient } from "@/types/patient";
import { formatDate, maskRc } from "@/utils/formatters";

interface PatientSearchState {
  key: string;
  items: Patient[];
  total_count: number;
  error: string | null;
}

interface WaitingRoomSearchProps {
  onOpenAddModal: (patient: Patient) => void;
}

export const WaitingRoomSearch = ({
  onOpenAddModal,
}: WaitingRoomSearchProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchState, setSearchState] = useState<PatientSearchState | null>(
    null,
  );

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  useEffect(() => {
    if (debouncedSearch.length < 2) return;

    let isActive = true;

    void getPatients({ search: debouncedSearch, active: true, pageSize: 10 })
      .then((response) => {
        if (!isActive) return;
        setSearchState({
          key: debouncedSearch,
          items: response.items,
          total_count: response.total_count,
          error: null,
        });
      })
      .catch(() => {
        if (!isActive) return;
        setSearchState({
          key: debouncedSearch,
          items: [],
          total_count: 0,
          error: "Pacientov sa nepodarilo vyhľadať.",
        });
      });

    return () => {
      isActive = false;
    };
  }, [debouncedSearch]);

  const currentSearch =
    searchState?.key === debouncedSearch ? searchState : null;

  const handleSelect = (patient: Patient) => {
    setSearchQuery("");
    onOpenAddModal(patient);
  };

  return (
    <div className="mt-4 pt-3 border-t border-border relative">
      <label className="block text-xs font-medium text-foreground mb-1">
        Zaradiť nového pacienta do čakárne (vyhľadať podľa mena, telefónu alebo
        rodného čísla):
      </label>
      <div className="relative max-w-xl">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => {
            setSearchState(null);
            setDebouncedSearch("");
            setSearchQuery(event.target.value);
          }}
          placeholder="Zadajte aspoň 2 znaky, napr. Kováčová, 850515..."
          className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-border bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F766E]/40 focus:border-primary"
        />
      </div>

      {/* Search Results Dropdown */}
      {searchQuery.trim().length >= 2 && (
        <div className="absolute left-0 mt-1 max-w-xl w-full bg-white rounded-lg shadow-xl border border-border py-1 z-40">
          {currentSearch === null ? (
            <p className="px-3 py-2 text-xs text-muted">Hľadám…</p>
          ) : currentSearch.error ? (
            <p className="px-3 py-2 text-xs text-muted">
              {currentSearch.error}
            </p>
          ) : currentSearch.items.length === 0 ? (
            <p className="px-3 py-2 text-xs text-muted">
              Žiadny aktívny pacient nevyhovuje hľadaniu.
            </p>
          ) : (
            <>
              <div className="px-3 py-1 text-[11px] font-semibold text-muted border-b border-border">
                Nájdení pacienti ({currentSearch.total_count}) - vyberte pre
                zaradenie
              </div>
              {currentSearch.items.map((patient) => (
                <button
                  key={patient.id}
                  type="button"
                  onClick={() => handleSelect(patient)}
                  className="w-full text-left px-3 py-2 hover:bg-primary-light/40 flex items-center justify-between text-xs transition-colors cursor-pointer border-b border-slate-100 last:border-b-0"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {patient.family_name} {patient.given_name}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      nar. {formatDate(patient.birth_date)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-slate-400">
                      {maskRc(patient.birth_number)}
                    </span>
                    <span className="text-[11px] font-medium text-primary bg-primary-light px-2 py-0.5 rounded">
                      + Zaradiť
                    </span>
                  </div>
                </button>
              ))}
              {currentSearch.total_count > currentSearch.items.length && (
                <p className="px-3 py-2 text-xs text-muted">
                  Zobrazených {currentSearch.items.length} z{" "}
                  {currentSearch.total_count} – spresnite hľadanie.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
