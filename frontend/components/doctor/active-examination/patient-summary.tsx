"use client";

import {
  formatDate,
  getInsurerName,
  getInterpretationBadge,
  maskRc,
} from "../../../utils/formatters";
import type { Patient } from "@/types/patient";
import type { Encounter } from "@/types/encounter";
import type { ObservationCode, VitalObservation } from "@/types/observation";

interface PatientSummaryProps {
  patient: Patient;
  encounter: Encounter;
  vitals: VitalObservation[];
  labs: VitalObservation[];
  observationCodes: ObservationCode[];
  onOpenPatientCard: () => void;
}

function getLatestObservations(
  observations: VitalObservation[],
): Map<number, VitalObservation> {
  const latest = new Map<number, VitalObservation>();
  observations.forEach((observation) => {
    const current = latest.get(observation.code_id);
    if (
      !current ||
      new Date(observation.effective_at).getTime() >
        new Date(current.effective_at).getTime()
    ) {
      latest.set(observation.code_id, observation);
    }
  });
  return latest;
}

export const PatientSummary = ({
  patient,
  encounter,
  vitals,
  labs,
  observationCodes,
  onOpenPatientCard,
}: PatientSummaryProps) => {
  const patientVitals = vitals.filter(
    (observation) => observation.patient_id === patient.id,
  );
  const patientLabs = labs.filter(
    (observation) => observation.patient_id === patient.id,
  );
  const latestVitals = getLatestObservations(patientVitals);
  const latestLabs = getLatestObservations(patientLabs);
  const vitalCodes = observationCodes.filter(
    (code) => code.category === "vital-signs",
  );
  const laboratoryCodes = observationCodes.filter(
    (code) => code.category === "laboratory",
  );

  return (
    <div className="bg-white rounded-lg border border-border p-4 shadow-xs text-xs space-y-3">
      <div>
        <div className="text-[11px] font-bold text-muted uppercase tracking-wider mb-1">
          Identifikácia pacienta
        </div>
        <div className="font-bold text-sm text-foreground">
          {patient.family_name} {patient.given_name}
        </div>
        <div className="text-muted font-mono mt-0.5">
          nar. {formatDate(patient.birth_date)} · {maskRc(patient.birth_number)}
        </div>
        <div className="text-slate-600 mt-1 font-mono">
          {getInsurerName(patient.insurer_code)}
        </div>
      </div>

      <div className="pt-2 border-t border-border">
        <div className="text-[11px] font-bold text-muted uppercase tracking-wider mb-1">
          Príčina návštevy
        </div>
        <div className="text-slate-800">{encounter.reason || "—"}</div>
      </div>

      <div className="pt-2 border-t border-border">
        <div className="text-[11px] font-bold text-primary uppercase tracking-wider mb-2">
          Vitálne funkcie (od sestry)
        </div>
        {patientVitals.length > 0 ? (
          <div className="space-y-1.5 font-mono text-[11px]">
            {vitalCodes.map((code) => {
              const observation = latestVitals.get(code.id);
              const value =
                observation?.value_num === null ||
                observation?.value_num === undefined
                  ? "—"
                  : `${observation.value_num} ${code.unit ?? ""}`.trim();

              return (
                <div
                  key={code.id}
                  className="flex items-center justify-between gap-2 p-1.5 rounded bg-background border border-border"
                >
                  <span className="text-muted font-sans">{code.display_sk}</span>
                  <span className="font-bold text-foreground tabular-nums">
                    {value}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-slate-400 italic text-[11px] bg-slate-50 p-2 rounded border border-slate-200">
            Vitály zatiaľ neboli sestrou zapísané.
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-border">
        <div className="text-[11px] font-bold text-muted uppercase tracking-wider mb-2">
          Posledné laboratórium:
        </div>
        <div className="space-y-1.5">
          {laboratoryCodes.map((code) => {
            const observation = latestLabs.get(code.id);
            const badge = observation
              ? getInterpretationBadge(observation.interpretation)
              : null;
            const value =
              observation?.value_num === null ||
              observation?.value_num === undefined
                ? "—"
                : `${observation.value_num.toFixed(code.decimals ?? 1)} ${
                    code.unit ?? ""
                  }`.trim();

            return (
              <div
                key={code.id}
                className="flex items-center justify-between gap-2 p-1.5 rounded bg-background border border-border"
              >
                <span className="font-medium text-muted">{code.display_sk}</span>
                <div className="font-mono tabular-nums flex items-center gap-1 font-bold">
                  <span
                    className={
                      badge?.isAbnormal ? "text-danger" : "text-foreground"
                    }
                  >
                    {value}
                  </span>
                  {badge?.icon && (
                    <span className="text-[10px] text-danger font-bold">
                      {badge.icon}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-2 border-t border-border">
        <button
          type="button"
          onClick={onOpenPatientCard}
          className="w-full py-1.5 text-xs text-primary bg-primary-light hover:bg-primary-light/80 rounded font-semibold transition-colors cursor-pointer text-center"
        >
          Otvoriť celú kartu pacienta →
        </button>
      </div>
    </div>
  );
};
