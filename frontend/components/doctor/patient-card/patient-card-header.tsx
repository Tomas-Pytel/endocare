"use client";

import React from "react";
import { FileDown, Stethoscope } from "lucide-react";
import {
  Condition,
  Encounter,
  Observation,
  ObservationCode,
  Patient,
  ReferenceRange,
} from "@/types/common";
import {
  formatDate,
  formatReferenceRange,
  getInsurerName,
  getInterpretationBadge,
  maskRc,
} from "../../../utils/formatters";

interface PatientCardHeaderProps {
  patient: Patient;
  patients: Patient[];
  patientConditions: Condition[];
  latestLabMap: Map<number, Observation>;
  latestLabs: Observation[];
  observationCodes: ObservationCode[];
  referenceRanges: ReferenceRange[];
  activeEncounter?: Encounter;
  onSelectPatient: (patientId: number) => void;
  onExport: () => void;
  onStartEncounter: (encounter: Encounter) => void;
}

export const PatientCardHeader = ({
  patient,
  patients,
  patientConditions,
  latestLabMap,
  latestLabs,
  observationCodes,
  referenceRanges,
  activeEncounter,
  onSelectPatient,
  onExport,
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
              patientConditions.map((condition) => (
                <span
                  key={condition.id}
                  className="inline-flex items-center gap-1 bg-primary-light text-primary border border-primary/20 text-xs px-2 py-0.5 rounded font-medium"
                >
                  <span className="font-mono font-bold">
                    {condition.icd10.code}
                  </span>
                  <span>{condition.icd10.display_sk}</span>
                </span>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={patient.id}
            onChange={(event) => onSelectPatient(Number(event.target.value))}
            className="text-xs rounded-md border border-border p-2 bg-white text-foreground focus:ring-2 focus:ring-[#0F766E]/40"
          >
            {patients.map((item) => (
              <option key={item.id} value={item.id}>
                {item.family_name} {item.given_name} ({maskRc(item.birth_number)})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onExport}
            className="px-3 py-2 bg-white hover:bg-slate-50 text-primary border border-primary/30 rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            title="Exportovať anamnézu a vyšetrenia do PDF"
          >
            <FileDown className="w-4 h-4" />
            <span>Export do PDF / Tlač</span>
          </button>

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
          Posledné laboratórne výsledky (odber{" "}
          {latestLabs[0] ? formatDate(latestLabs[0].effective_at) : "-"}):
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((codeId) => {
            const observation = latestLabMap.get(codeId);
            const code = observationCodes.find((item) => item.id === codeId);
            const reference = referenceRanges.find(
              (item) => item.code_id === codeId,
            );
            const badge = observation
              ? getInterpretationBadge(observation.interpretation)
              : null;
            const referenceRangeText = formatReferenceRange(reference);

            return (
              <div
                key={codeId}
                className={`p-3 rounded-lg border transition-all ${
                  badge?.isAbnormal
                    ? "bg-rose-50/50 border-rose-200"
                    : "bg-background border-border"
                }`}
              >
                <div className="text-xs font-medium text-muted">
                  {code?.display_sk.split(" ")[0]}
                </div>
                <div className="flex items-baseline gap-1.5 mt-1 font-mono">
                  <span
                    className={`text-base font-bold tabular-nums ${badge?.isAbnormal ? "text-danger" : "text-foreground"}`}
                  >
                    {observation
                      ? observation.value_num.toFixed(code?.decimals ?? 1)
                      : "-"}
                  </span>
                  <span className="text-[11px] text-muted">{code?.unit}</span>
                  {badge?.icon && (
                    <span className="text-xs font-bold text-danger ml-0.5">
                      {badge.icon}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                  Norma: ({referenceRangeText ?? "-"})
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
