"use client";

import { InsurerCode } from "@/types/patient";
import { Search, UserPlus, Users } from "lucide-react";

export type InsurerFilter = "all" | InsurerCode;

interface PatientFiltersProps {
  count: number;
  isDoctor: boolean;
  search: string;
  insurerFilter: InsurerFilter;
  onlyActive: boolean;
  onSearchChange: (search: string) => void;
  onInsurerChange: (insurer: InsurerFilter) => void;
  onOnlyActiveChange: (onlyActive: boolean) => void;
  onCreatePatient: () => void;
}

export const PatientFilters = ({
  count,
  isDoctor,
  search,
  insurerFilter,
  onlyActive,
  onSearchChange,
  onInsurerChange,
  onOnlyActiveChange,
  onCreatePatient,
}: PatientFiltersProps) => (
  <div className="bg-white rounded-lg border border-border p-4 shadow-xs">
    {/** Patient List Summary */}
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          <h2 className="text-base font-bold text-foreground">
            Zoznam a vyhľadávanie pacientov
          </h2>
        </div>
        <p className="text-xs text-muted mt-0.5">Celkovo {count} pacientov</p>
      </div>

      {!isDoctor && (
        <button
          type="button"
          onClick={onCreatePatient}
          className="px-3.5 py-2 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Nový pacient</span>
        </button>
      )}
    </div>

    {/** Search and Filters */}
    <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center gap-4 text-xs">
      <div className="relative flex-1 min-w-60">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Hľadať podľa priezviska, mena, RČ alebo telefónu..."
          className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-border bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F766E]/40"
        />
      </div>

      <div className="flex items-center gap-2">
        <span className="text-muted font-medium">Poisťovňa:</span>
        <select
          value={insurerFilter}
          onChange={(e) => onInsurerChange(e.target.value as InsurerFilter)}
          className="text-xs rounded-md border border-border p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F766E]/40"
        >
          <option value="all">Všetky poisťovne</option>
          <option value="24">Dôvera (24)</option>
          <option value="25">VšZP (25)</option>
          <option value="27">Union (27)</option>
        </select>
      </div>

      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={onlyActive}
          onChange={(e) => onOnlyActiveChange(e.target.checked)}
          className="rounded border-border text-primary focus:ring-[#0F766E]"
        />
        <span className="text-foreground">Len aktívni pacienti</span>
      </label>
    </div>
  </div>
);
