"use client";

import React from "react";
import { Stethoscope } from "lucide-react";
import type { Patient } from "@/types/patient";
import type { Encounter } from "@/types/encounter";
import type { ObservationCode, VitalObservation } from "@/types/observation";
import type { PatientCondition } from "@/types/clinical-document";
import type { ICD10 } from "@/types/reference-data";
import {
  formatDate,
  formatReferenceRange,
  getInsurerName,
  getInterpretationBadge,
  maskRc,
} from "../../../utils/formatters";

interface PatientCardHeaderProps {
  patient: Patient;
  patientConditions: PatientCondition[];
  latestLabMap: Map<number, VitalObservation>;
  observationCodes: ObservationCode[];
  icd10List: ICD10[];
  activeEncounter?: Encounter;
  onStartEncounter: (encounter: Encounter) => void;
}

export const PatientCardHeader = ({
  patient,
  patientConditions,
  latestLabMap,
  observationCodes,
  icd10List,
  activeEncounter,
  onStartEncounter,
}: PatientCardHeaderProps) => {
  return (
    <div className="bg-white rounded-lg border border-border p-5 shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-foreground">
              {patient.family_name} {patient.given_name}
            </h2>
            <span className="text-xs font-mono bg-background border border-border text-slate-700 px-2 py-0.5 rounded">
              {getInsurerName(patient.insurer_code)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted mt-1 font-mono">
            <span>Narodenie: {formatDate(patient.birth_date)}</span>
            <span>·</span>
            <span>Rodné číslo: {maskRc(patient.birth_number)}</span>
            <span>·</span>
            <span>Tel: {patient.phone || "-"}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
            <span className="text-xs font-semibold text-foreground mr-1">
              Aktívne diagnózy:
            </span>
            {patientConditions.length === 0 ? (
              <span className="text-xs text-slate-400 italic">
                Žiadne zaznamenané diagnózy
              </span>
            ) : (
              patientConditions.map((condition) => {
                const diagnosis = icd10List.find(
                  (item) => item.id === condition.icd10_id,
                );
                return (
                  <span
                    key={condition.id}
                    className="inline-flex items-center gap-1 bg-primary-light text-primary border border-primary/20 text-xs px-2 py-0.5 rounded font-medium"
                  >
                    <span className="font-mono font-bold">
                      {diagnosis?.code ?? "-"}
                    </span>
                    <span>{diagnosis?.display_sk ?? "-"}</span>
                  </span>
                );
              })
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeEncounter && (
            <button
              type="button"
              onClick={() => onStartEncounter(activeEncounter)}
              className="px-3.5 py-2 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Stethoscope className="w-4 h-4" />
              <span>Začať vyšetrenie</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-4">
        <div className="text-[11px] font-bold text-muted uppercase tracking-wider mb-2">
          Posledné laboratórne výsledky
        </div>

        {latestLabMap.size === 0 ? (
          <div className="text-xs text-slate-400 italic">
            Žiadne laboratórne výsledky.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Array.from(latestLabMap, ([codeId, observation]) => {
              const code = observationCodes.find((item) => item.id === codeId);
              const badge = getInterpretationBadge(observation.interpretation);
              const referenceRangeText = formatReferenceRange({
                low: observation.ref_low,
                high: observation.ref_high,
              });

              return (
                <div
                  key={codeId}
                  className={`p-3 rounded-lg border transition-all ${
                    badge.isAbnormal
                      ? "bg-rose-50/50 border-rose-200"
                      : "bg-background border-border"
                  }`}
                >
                  <div className="text-xs font-medium text-muted">
                    {code?.display_sk}
                  </div>
                  <div className="flex items-baseline gap-1.5 mt-1 font-mono">
                    <span
                      className={`text-base font-bold tabular-nums ${badge.isAbnormal ? "text-danger" : "text-foreground"}`}
                    >
                      {observation.value_num !== null
                        ? observation.value_num.toFixed(code?.decimals ?? 1)
                        : "-"}
                    </span>
                    <span className="text-[11px] text-muted">{code?.unit}</span>
                    {badge.icon && (
                      <span className="text-xs font-bold text-danger ml-0.5">
                        {badge.icon}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    Norma: ({referenceRangeText ?? "-"})
                  </div>
                  <div className="text-[10px] text-muted font-mono mt-0.5">
                    Odber: {formatDate(observation.effective_at)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
