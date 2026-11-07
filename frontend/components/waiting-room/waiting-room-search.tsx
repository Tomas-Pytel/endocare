"use client";

import { useState, useEffect, useMemo } from "react";
import { Search } from "lucide-react";
import { Patient } from "@/types/patient";
import { formatDate, maskRc } from "@/utils/formatters";

interface WaitingRoomSearchProps {
  patients: Patient[];
  onOpenAddModal: (patientId: number) => void;
}

export const WaitingRoomSearch = ({
  patients,
  onOpenAddModal,
}: WaitingRoomSearchProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Debounce search query 300ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Patients matching search query
  const searchResults = useMemo(() => {
    if (debouncedQuery.length < 2) return [];
    const q = debouncedQuery.toLowerCase();
    return patients.filter(
      (p) =>
        p.active &&
        (p.family_name.toLowerCase().includes(q) ||
          p.given_name.toLowerCase().includes(q) ||
          (p.birth_number ?? "").replace("/", "").includes(q.replace("/", "")) ||
          p.phone?.toLowerCase().includes(q) ||
          formatDate(p.birth_date).toLowerCase().includes(q)),
    );
  }, [debouncedQuery, patients]);

  const handleSelect = (patientId: number) => {
    setSearchQuery("");
    onOpenAddModal(patientId);
  };

  return (
    <div className="mt-4 pt-3 border-t border-border relative">
      <label className="block text-xs font-medium text-foreground mb-1">
        Zaradiť nového pacienta do čakárne (vyhľadať podľa mena, telefónu,
        dátumu narodenia alebo rodného čísla):
      </label>
      <div className="relative max-w-xl">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Zadajte aspoň 2 znaky, napr. Kováčová, 15.05.1990, 850515..."
          className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-border bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F766E]/40 focus:border-primary"
        />
      </div>

      {/* Search Results Dropdown */}
      {searchResults.length > 0 && (
        <div className="absolute left-0 mt-1 max-w-xl w-full bg-white rounded-lg shadow-xl border border-border py-1 z-40">
          <div className="px-3 py-1 text-[11px] font-semibold text-muted border-b border-border">
            Nájdení pacienti ({searchResults.length}) - vyberte pre zaradenie
          </div>
          {searchResults.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelect(p.id)}
              className="w-full text-left px-3 py-2 hover:bg-primary-light/40 flex items-center justify-between text-xs transition-colors cursor-pointer border-b border-slate-100 last:border-b-0"
            >
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">
                  {p.family_name} {p.given_name}
                </span>
                <span className="text-slate-400">·</span>
                <span className="font-mono text-slate-500 tabular-nums">
                  nar. {formatDate(p.birth_date)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-slate-400">
                  {maskRc(p.birth_number)}
                </span>
                <span className="text-[11px] font-medium text-primary bg-primary-light px-2 py-0.5 rounded">
                  + Zaradiť
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
