"use client";

import { Layers, Search, Trash2 } from "lucide-react";
import type { ICD10, ExaminationDiagnosis } from "@/types/common";

interface DiagnosesProps {
  isLocked: boolean;
  icd10List: ICD10[];
  diagnoses: ExaminationDiagnosis[];
  search: string;
  onSearchChange: (value: string) => void;
  onAdd: (icd10Id: number) => void;
  onRemove: (icd10Id: number) => void;
  onRoleChange: (icd10Id: number, role: ExaminationDiagnosis["role"]) => void;
}

export const Diagnoses = ({
  isLocked,
  icd10List,
  diagnoses,
  search,
  onSearchChange,
  onAdd,
  onRemove,
  onRoleChange,
}: DiagnosesProps) => {
  const filteredIcd = icd10List.filter((item) => {
    if (!search.trim()) return false;
    const query = search.toLowerCase();
    return (
      item.code.toLowerCase().includes(query) ||
      item.display_sk.toLowerCase().includes(query)
    );
  });

  return (
    <section className="bg-white rounded-lg border border-border p-5 shadow-xs space-y-4">
      <h3 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2">
        <Layers className="w-4 h-4" />
        2. Diagnózy pre návštevu (Číselník MKCH-10)
      </h3>

      {!isLocked && (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Vyhľadať kód alebo názov MKCH-10, napr. E03.9, Tyreotoxikóza..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-border focus:ring-2 focus:ring-[#0F766E]/40"
          />

          {filteredIcd.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 bg-white border border-border rounded-md shadow-lg z-30 max-h-48 overflow-y-auto divide-y divide-border">
              {filteredIcd.map((icd) => (
                <button
                  key={icd.id}
                  type="button"
                  onClick={() => onAdd(icd.id)}
                  className="w-full p-2.5 text-xs hover:bg-primary-light/50 cursor-pointer flex items-center justify-between text-left"
                >
                  <span className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary">
                      {icd.code}
                    </span>
                    <span className="text-foreground">{icd.display_sk}</span>
                  </span>
                  <span className="text-[11px] text-primary font-medium">
                    + Pridať
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="space-y-2">
        {diagnoses.map((diagnosis) => {
          const icd = icd10List.find((item) => item.id === diagnosis.icd10Id);
          return (
            <div
              key={diagnosis.icd10Id}
              className="p-3 rounded-lg border border-border bg-background flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono font-bold bg-primary-light text-primary px-2 py-0.5 rounded">
                  {icd?.code}
                </span>
                <span className="font-semibold text-foreground">
                  {icd?.display_sk}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <select
                  disabled={isLocked}
                  value={diagnosis.role}
                  onChange={(event) =>
                    onRoleChange(
                      diagnosis.icd10Id,
                      event.target.value as "primary" | "secondary",
                    )
                  }
                  className="text-xs rounded border border-border p-1 bg-white"
                >
                  <option value="primary">Hlavná diagnóza</option>
                  <option value="secondary">Vedľajšia diagnóza</option>
                </select>

                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => onRemove(diagnosis.icd10Id)}
                    className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                    aria-label={`Odstrániť diagnózu ${icd?.code ?? ""}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
