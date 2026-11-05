"use client";

import {
  formatDate,
  formatTime,
  getInsurerName,
  getInterpretationBadge,
  maskRc,
} from "../../../utils/formatters";
import type {
  Patient,
  Encounter,
  Observation,
  ObservationCode,
} from "@/types/common";

interface PatientSummaryProps {
  patient?: Patient;
  encounter?: Encounter;
  observations: Observation[];
  observationCodes: ObservationCode[];
  onOpenPatientCard: () => void;
}

export const PatientSummary = ({
  patient,
  encounter,
  observations,
  observationCodes,
  onOpenPatientCard,
}: PatientSummaryProps) => {
  const patientObservations = observations.filter(
    (observation) =>
      observation.patient_id === patient?.id &&
      [1, 2, 3, 4].includes(observation.code_id),
  );
  const latestObservations = new Map<number, (typeof patientObservations)[0]>();
  patientObservations.forEach((observation) =>
    latestObservations.set(observation.code_id, observation),
  );

  const vitalObservations = observations
    .filter(
      (observation) =>
        observation.patient_id === patient?.id &&
        [5, 6, 7, 8, 9].includes(observation.code_id),
    )
    .sort(
      (a, b) =>
        new Date(a.effective_at).getTime() - new Date(b.effective_at).getTime(),
    );
  const latestVitals = new Map<number, (typeof vitalObservations)[0]>();
  vitalObservations.forEach((observation) =>
    latestVitals.set(observation.code_id, observation),
  );

  const weight = latestVitals.get(5);
  const height = latestVitals.get(6);
  const systolic = latestVitals.get(7);
  const diastolic = latestVitals.get(8);
  const pulse = latestVitals.get(9);
  const bmi =
    weight && height && height.value_num > 0
      ? (weight.value_num / Math.pow(height.value_num / 100, 2)).toFixed(1)
      : null;

  return (
    <div className="bg-white rounded-lg border border-border p-4 shadow-xs text-xs space-y-3">
      <div>
        <div className="text-[11px] font-bold text-muted uppercase tracking-wider mb-1">
          Identifikácia pacienta
        </div>
        <div className="font-bold text-sm text-foreground">
          {patient?.family_name} {patient?.given_name}
        </div>
        <div className="text-muted font-mono mt-0.5">
          nar. {formatDate(patient?.birth_date)} · {maskRc(patient?.birth_number)}
        </div>
        <div className="text-slate-600 mt-1 font-mono">
          {getInsurerName(patient?.insurer_code)}
        </div>
      </div>

      <div className="pt-2 border-t border-border">
        <div className="text-[11px] font-bold text-muted uppercase tracking-wider mb-1">
          Príčina návštevy
        </div>
        <div className="text-slate-800">
          {encounter?.reason || "Pravidelná kontrola"}
        </div>
      </div>

      <div className="pt-2 border-t border-border">
        <div className="text-[11px] font-bold text-primary uppercase tracking-wider mb-2 flex items-center justify-between">
          <span>Vitálne funkcie (od sestry)</span>
          {systolic && (
            <span className="text-[10px] text-slate-400 font-mono">
              {formatTime(systolic.effective_at)}
            </span>
          )}
        </div>
        {systolic || weight ? (
          <div className="space-y-1.5 font-mono text-[11px]">
            <div className="flex items-center justify-between p-1.5 rounded bg-background border border-border">
              <span className="text-muted font-sans">Krvný tlak:</span>
              <span className="font-bold text-foreground tabular-nums">
                {systolic?.value_num ?? "-"}/{diastolic?.value_num ?? "-"} mm Hg
              </span>
            </div>
            <div className="flex items-center justify-between p-1.5 rounded bg-background border border-border">
              <span className="text-muted font-sans">Tepová frekvencia:</span>
              <span className="font-bold text-foreground tabular-nums">
                {pulse?.value_num ?? "-"} /min
              </span>
            </div>
            <div className="flex items-center justify-between p-1.5 rounded bg-background border border-border">
              <span className="text-muted font-sans">Hmotnosť / BMI:</span>
              <span className="font-bold text-foreground tabular-nums">
                {weight?.value_num ?? "-"} kg {bmi && `(${bmi})`}
              </span>
            </div>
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
          {[1, 2, 3, 4].map((codeId) => {
            const observation = latestObservations.get(codeId);
            const code = observationCodes.find((item) => item.id === codeId);
            const badge = observation
              ? getInterpretationBadge(observation.interpretation)
              : null;

            return (
              <div
                key={codeId}
                className="flex items-center justify-between p-1.5 rounded bg-background border border-border"
              >
                <span className="font-medium text-muted">
                  {code?.display_sk.split(" ")[0]}
                </span>
                <div className="font-mono tabular-nums flex items-center gap-1 font-bold">
                  <span
                    className={
                      badge?.isAbnormal ? "text-danger" : "text-foreground"
                    }
                  >
                    {observation
                      ? observation.value_num.toFixed(code?.decimals ?? 1)
                      : "-"}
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
