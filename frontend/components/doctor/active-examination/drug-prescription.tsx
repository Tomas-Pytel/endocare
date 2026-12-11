"use client";

import { useState } from "react";
import { Pill, RotateCcw, Search, Trash2 } from "lucide-react";
import type {
  FieldArrayWithId,
  FieldErrors,
  UseFormRegister,
} from "react-hook-form";
import type { ExaminationFormInput } from "@/schemas/clinical-document.schema";
import {
  CODE_LIST_SEARCH_LIMIT,
  CODE_LIST_SEARCH_MIN_LENGTH,
  useDrugSearch,
} from "@/hooks/use-code-list-search";
import type { Drug } from "@/types/reference-data";

interface DrugPrescriptionProps {
  isLocked: boolean;
  knownDrugs: Record<number, Drug>;
  fields: FieldArrayWithId<ExaminationFormInput, "prescriptions">[];
  register: UseFormRegister<ExaminationFormInput>;
  errors: FieldErrors<ExaminationFormInput>;
  search: string;
  onSearchChange: (value: string) => void;
  onAdd: (drug: Drug) => void;
  onRepeatLast?: () => void;
  onRemove: (index: number) => void;
}

export const DrugPrescription = ({
  isLocked,
  knownDrugs,
  fields,
  register,
  errors,
  search,
  onSearchChange,
  onAdd,
  onRepeatLast,
  onRemove,
}: DrugPrescriptionProps) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const currentSearch = useDrugSearch(search);

  return (
    <section className="bg-white rounded-lg border border-border p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2">
          <Pill className="w-4 h-4" />
          4. Predpis liekov (Elektronický recept ŠÚKL)
        </h3>
        {!isLocked && onRepeatLast && (
          <button
            type="button"
            onClick={onRepeatLast}
            className="px-2.5 py-1 text-xs text-primary bg-primary-light hover:bg-primary-light/80 rounded border border-primary/30 font-medium flex items-center gap-1 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Zopakovať posledný predpis</span>
          </button>
        )}
      </div>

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
            placeholder="Zadajte aspoň 2 znaky – názov, účinná látka, ŠÚKL alebo ATC kód"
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
                    Žiadny liek nevyhovuje hľadaniu.
                  </p>
                ) : (
                  <>
                    {currentSearch.items.map((drug) => (
                      <button
                        key={drug.id}
                        type="button"
                        onClick={() => {
                          onAdd(drug);
                          setIsDropdownOpen(false);
                        }}
                        className="w-full p-2.5 text-xs hover:bg-primary-light/50 cursor-pointer flex items-center justify-between text-left"
                      >
                        <span className="min-w-0">
                          <span className="block font-bold text-foreground">
                            {drug.name}
                          </span>
                          <span className="block text-[11px] text-slate-500">
                            {drug.supplement ?? "-"}
                          </span>
                          <span className="block text-[11px] text-slate-400 font-mono">
                            ATC: {drug.atc_code ?? "-"} · ŠÚKL: {drug.sukl_code}
                          </span>
                        </span>
                        <span className="text-[11px] text-primary font-medium">
                          + Pridať liek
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

      <div className="space-y-3">
        {fields.map((field, index) => {
          const prescriptionErrors = errors.prescriptions?.[index];
          const drug = knownDrugs[field.drug_id];
          return (
            <div
              key={field.id}
              className="p-3.5 rounded-lg border border-border bg-background space-y-2 text-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-foreground">
                    {drug?.name ?? `#${field.drug_id}`}
                  </span>
                  {drug?.supplement && (
                    <span className="text-[11px] text-muted">
                      {drug.supplement}
                    </span>
                  )}
                  {fields[index].previous_request_id !== null && (
                    <span className="text-[10px] text-primary bg-primary-light px-1.5 py-0.5 rounded">
                      Opakovaný predpis
                    </span>
                  )}
                </div>
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => onRemove(index)}
                    className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                    aria-label={`Odstrániť predpis ${drug?.name ?? ""}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {drug?.is_active === false && (
                <p className="font-semibold text-danger">
                  Liek nemá platnú registráciu – odstráňte ho z predpisu.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-muted mb-0.5">
                    Dávkovanie textom
                  </label>
                  <input
                    type="text"
                    disabled={isLocked}
                    {...register(`prescriptions.${index}.dosage_text`)}
                    className="w-full text-xs rounded border border-border p-1.5 bg-white disabled:bg-slate-50"
                  />
                  {prescriptionErrors?.dosage_text?.message && (
                    <p className="text-[11px] text-danger mt-1">
                      {prescriptionErrors.dosage_text.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] text-muted mb-0.5">
                    Počet balení
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    step="1"
                    disabled={isLocked}
                    {...register(`prescriptions.${index}.packs`)}
                    className="w-full text-xs rounded border border-border p-1.5 bg-white font-mono tabular-nums disabled:bg-slate-50"
                  />
                  {prescriptionErrors?.packs?.message && (
                    <p className="text-[11px] text-danger mt-1">
                      {prescriptionErrors.packs.message}
                    </p>
                  )}
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  disabled={isLocked}
                  {...register(`prescriptions.${index}.is_chronic`)}
                  className="accent-primary"
                />
                Chronická liečba
              </label>
            </div>
          );
        })}
      </div>
    </section>
  );
};
