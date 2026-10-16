import React, { ReactNode } from "react";
import { Download, History } from "lucide-react";
import type { AppUser, Patient } from "@/types/common";

interface AuditLogToolbarProps {
  users: AppUser[];
  patients: Patient[];
  search: string;
  onSearchChange: (value: string) => void;
  userFilter: number | "all";
  onUserFilterChange: (value: number | "all") => void;
  selectedPatientId: number | "all";
  onPatientFilterChange: (value: number | "all") => void;
  actionFilter: string;
  onActionFilterChange: (value: string) => void;
  outcomeFilter: string;
  onOutcomeFilterChange: (value: string) => void;
  onExport: () => void;
}

const selectClassName =
  "w-full p-2 text-xs rounded-md border border-[#E2E8F0] bg-white focus:ring-2 focus:ring-[#0F766E]/40";

const FilterField = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div>
    <label className="block text-[11px] text-muted mb-1">{label}</label>
    {children}
  </div>
);

export const AuditLogToolbar = ({
  users,
  patients,
  search,
  onSearchChange,
  userFilter,
  onUserFilterChange,
  selectedPatientId,
  onPatientFilterChange,
  actionFilter,
  onActionFilterChange,
  outcomeFilter,
  onOutcomeFilterChange,
  onExport,
}: AuditLogToolbarProps) => (
  <div className="bg-white rounded-lg border border-border p-4 shadow-xs">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-primary" />
          <h2 className="text-base font-bold text-foreground">
            Bezpečnostný audit log (Audit Trail)
          </h2>
        </div>
        <p className="text-xs text-muted mt-0.5">
          Nemenný append-only záznam udalostí v zmysle IEC 81001-5-1, GDPR a
          zákona 153/2013 Z. z.
        </p>
      </div>

      <button
        type="button"
        onClick={onExport}
        className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-border rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
      >
        <Download className="w-4 h-4 text-slate-500" />
        <span>Exportovať audit log (JSON)</span>
      </button>
    </div>

    <div className="mt-4 pt-3 border-t border-border grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
      <FilterField label="Fulltext filter:">
        <input
          type="text"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Hľadať..."
          className={selectClassName}
        />
      </FilterField>

      <FilterField label="Používateľ:">
        <select
          value={userFilter}
          onChange={(event) =>
            onUserFilterChange(
              event.target.value === "all" ? "all" : Number(event.target.value),
            )
          }
          className={selectClassName}
        >
          <option value="all">Všetci používatelia</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.given_name} {user.family_name}
            </option>
          ))}
        </select>
      </FilterField>

      <FilterField label="Pacient (kto otvoril pacienta X):">
        <select
          value={selectedPatientId}
          onChange={(event) =>
            onPatientFilterChange(
              event.target.value === "all" ? "all" : Number(event.target.value),
            )
          }
          className={selectClassName}
        >
          <option value="all">Všetci pacienti</option>
          {patients.map((patient) => (
            <option key={patient.id} value={patient.id}>
              {patient.family_name} {patient.given_name}
            </option>
          ))}
        </select>
      </FilterField>

      <FilterField label="Akcia:">
        <select
          value={actionFilter}
          onChange={(event) => onActionFilterChange(event.target.value)}
          className={selectClassName}
        >
          <option value="all">Všetky akcie</option>
          <option value="CREATE">CREATE (vytvorenie)</option>
          <option value="READ">READ (čítanie / otvorenie)</option>
          <option value="UPDATE">UPDATE (zmena)</option>
          <option value="LOGIN">LOGIN (prihlásenie)</option>
          <option value="LOGIN_FAILED">LOGIN_FAILED (neúspešné)</option>
          <option value="EXPORT">EXPORT (export dát)</option>
        </select>
      </FilterField>

      <FilterField label="Výsledok:">
        <select
          value={outcomeFilter}
          onChange={(event) => onOutcomeFilterChange(event.target.value)}
          className={selectClassName}
        >
          <option value="all">Všetky stavy</option>
          <option value="SUCCESS">SUCCESS (Úspešné)</option>
          <option value="DENIED">DENIED (Odmietnuté)</option>
          <option value="ERROR">ERROR (Chyba)</option>
        </select>
      </FilterField>
    </div>
  </div>
);
