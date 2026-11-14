"use client";

import { useState } from "react";
import { Layers, Search, Trash2 } from "lucide-react";
import {
  CODE_LIST_SEARCH_LIMIT,
  CODE_LIST_SEARCH_MIN_LENGTH,
  useIcd10Search,
} from "@/hooks/use-code-list-search";
import type { ICD10 } from "@/types/reference-data";

interface DiagnosesProps {
  isLocked: boolean;
  knownDiagnoses: Record<number, ICD10>;
  diagnoses: number[];
  search: string;
  onSearchChange: (value: string) => void;
  onAdd: (diagnosis: ICD10) => void;
  onRemove: (icd10Id: number) => void;
}

export const Diagnoses = ({
  isLocked,
  knownDiagnoses,
  diagnoses,
  search,
  onSearchChange,
  onAdd,
  onRemove,
}: DiagnosesProps) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const currentSearch = useIcd10Search(search);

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
            onFocus={() => setIsDropdownOpen(true)}
            onBlur={() => setIsDropdownOpen(false)}
            onChange={(event) => {
              onSearchChange(event.target.value);
              setIsDropdownOpen(true);
            }}
            placeholder="Zadajte aspoň 2 znaky – kód alebo názov MKCH-10, napr. E11.3, hypotyreóza"
            className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-border focus:ring-2 focus:ring-[#0F766E]/40"
          />

          {isDropdownOpen &&
            search.trim().length >= CODE_LIST_SEARCH_MIN_LENGTH && (
              <div
                className="absolute left-0 right-0 mt-1 bg-white border border-border rounded-md shadow-lg z-30 max-h-48 overflow-y-auto divide-y divide-border"
                onMouseDown={(event) => event.preventDefault()}
              >
                {currentSearch === null ? (
                  <p className="px-3 py-2 text-xs text-muted">Hľadám…</p>
                ) : currentSearch.error ? (
                  <p className="px-3 py-2 text-xs text-muted">
                    {currentSearch.error}
                  </p>
                ) : currentSearch.items.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-muted">
                    Žiadna diagnóza nevyhovuje hľadaniu.
                  </p>
                ) : (
                  <>
                    {currentSearch.items.map((icd) => (
                      <button
                        key={icd.id}
                        type="button"
                        onClick={() => {
                          onAdd(icd);
                          setIsDropdownOpen(false);
                        }}
                        className="w-full p-2.5 text-xs hover:bg-primary-light/50 cursor-pointer flex items-center justify-between text-left"
                      >
                        <span className="flex items-center gap-2">
                          <span className="font-mono font-bold text-primary">
                            {icd.code}
                          </span>
                          {icd.dual_coding_mark !== null && (
                            <span className="font-mono text-primary">
                              {icd.dual_coding_mark}
                            </span>
                          )}
                          <span className="text-foreground">
                            {icd.display_sk}
                          </span>
                        </span>
                        <span className="text-[11px] text-primary font-medium">
                          + Pridať
                        </span>
                      </button>
                    ))}
                    {currentSearch.items.length === CODE_LIST_SEARCH_LIMIT && (
                      <p className="px-3 py-2 text-xs text-muted">
                        Zobrazených prvých 20 – spresnite hľadanie.
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
        </div>
      )}

      <div className="space-y-2">
        {diagnoses.map((icd10Id) => {
          const icd = knownDiagnoses[icd10Id];
          return (
            <div
              key={icd10Id}
              className="p-3 rounded-lg border border-border bg-background flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono font-bold bg-primary-light text-primary px-2 py-0.5 rounded">
                  {icd?.code ?? `#${icd10Id}`}
                  {icd?.dual_coding_mark}
                </span>
                <span className="font-semibold text-foreground">
                  {icd?.display_sk}
                </span>
              </div>

              <div className="flex items-center gap-3">
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => onRemove(icd10Id)}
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
