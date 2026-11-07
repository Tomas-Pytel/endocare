"use client";

import React from "react";
import type { ObservationCode, VitalObservation } from "@/types/observation";
import {
  formatDate,
  formatReferenceRange,
  formatTime,
  getInterpretationBadge,
} from "../../../utils/formatters";

const WEIGHT_LOINC = "29463-7";
const HEIGHT_LOINC = "8302-2";

interface PatientCardVitalsProps {
  observations: VitalObservation[];
  observationCodes: ObservationCode[];
}

function calculateBmi(
  weight: number | null | undefined,
  height: number | null | undefined,
): string | null {
  if (
    weight === null ||
    weight === undefined ||
    height === null ||
    height === undefined ||
    height <= 0
  ) {
    return null;
  }

  return (weight / (height / 100) ** 2).toFixed(1);
}

export const PatientCardVitals = ({
  observations,
  observationCodes,
}: PatientCardVitalsProps) => {
  const vitalCodes = observationCodes.filter(
    (code) => code.category === "vital-signs",
  );
  const sortedObservations = [...observations].sort(
    (first, second) =>
      new Date(first.effective_at).getTime() -
      new Date(second.effective_at).getTime(),
  );
  const latestVitals = new Map<number, VitalObservation>();
  sortedObservations.forEach((observation) =>
    latestVitals.set(observation.code_id, observation),
  );

  const weightCode = observationCodes.find(
    (code) => code.code === WEIGHT_LOINC,
  );
  const heightCode = observationCodes.find(
    (code) => code.code === HEIGHT_LOINC,
  );
  const bmi = calculateBmi(
    weightCode ? latestVitals.get(weightCode.id)?.value_num : undefined,
    heightCode ? latestVitals.get(heightCode.id)?.value_num : undefined,
  );

  const groupedObservations = new Map<
    string,
    { time: string; measurements: Map<number, VitalObservation> }
  >();
  sortedObservations.forEach((observation) => {
    const timeKey = observation.effective_at.substring(0, 16);
    let group = groupedObservations.get(timeKey);
    if (!group) {
      group = {
        time: observation.effective_at,
        measurements: new Map<number, VitalObservation>(),
      };
      groupedObservations.set(timeKey, group);
    }
    group.measurements.set(observation.code_id, observation);
  });
  const history = Array.from(groupedObservations.values()).reverse();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
          Prehľad vitálnych funkcií pacienta
        </h4>
        <span className="text-xs text-muted">Antropometria a hemodynamika</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {vitalCodes.map((code) => {
          const observation = latestVitals.get(code.id);
          const valueNum = observation?.value_num;
          const hasValue = valueNum !== null && valueNum !== undefined;
          const badge = observation && hasValue
            ? getInterpretationBadge(observation.interpretation)
            : null;
          const referenceRange =
            observation && hasValue
              ? formatReferenceRange({
                  low: observation.ref_low,
                  high: observation.ref_high,
                })
              : null;

          return (
            <div
              key={code.id}
              className={`p-3 rounded-lg border ${
                badge?.isAbnormal
                  ? "bg-rose-50/50 border-rose-200"
                  : "bg-background border-border"
              }`}
            >
              <div className="text-xs text-muted">{code.display_sk}</div>
              <div className="flex items-baseline gap-1.5 mt-1 font-mono">
                <span
                  className={`text-lg font-bold tabular-nums ${
                    badge?.isAbnormal ? "text-danger" : "text-foreground"
                  }`}
                >
                  {valueNum !== null && valueNum !== undefined
                    ? valueNum.toFixed(code.decimals ?? 0)
                    : "-"}
                </span>
                {code.unit !== null && (
                  <span className="text-[11px] text-muted">{code.unit}</span>
                )}
                {badge?.icon && (
                  <span className="text-xs font-bold text-danger ml-0.5">
                    {badge.icon}
                  </span>
                )}
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                Norma: {referenceRange ?? "-"}
              </div>
            </div>
          );
        })}
        <div className="p-3 bg-background rounded-lg border border-border">
          <div className="text-xs text-muted">BMI</div>
          <div className="text-lg font-bold font-mono text-primary mt-1 tabular-nums">
            {bmi ? `${bmi} kg/m²` : "-"}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            orientačný výpočet
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-border overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="bg-background text-muted border-b border-border">
              <th className="py-2.5 px-3 font-semibold">Dátum merania</th>
              {vitalCodes.map((code) => (
                <th key={code.id} className="py-2.5 px-3 font-semibold">
                  {code.unit !== null
                    ? `${code.display_sk} (${code.unit})`
                    : code.display_sk}
                </th>
              ))}
              <th className="py-2.5 px-3 font-semibold">BMI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {history.length === 0 ? (
              <tr>
                <td
                  colSpan={vitalCodes.length + 2}
                  className="py-6 text-center text-slate-400 italic"
                >
                  Zatiaľ žiadne zaznamenané vitály.
                </td>
              </tr>
            ) : (
              history.map(({ time, measurements }) => {
                const rowBmi = calculateBmi(
                  weightCode
                    ? measurements.get(weightCode.id)?.value_num
                    : undefined,
                  heightCode
                    ? measurements.get(heightCode.id)?.value_num
                    : undefined,
                );

                return (
                  <tr key={time} className="hover:bg-background">
                    <td className="py-2 px-3 font-mono tabular-nums text-foreground">
                      {formatDate(time)}{" "}
                      <span className="text-muted">{formatTime(time)}</span>
                    </td>
                    {vitalCodes.map((code) => {
                      const value = measurements.get(code.id)?.value_num;
                      return (
                        <td
                          key={code.id}
                          className="py-2 px-3 font-mono tabular-nums"
                        >
                          {value === null || value === undefined
                            ? "-"
                            : value.toFixed(code.decimals ?? 0)}
                        </td>
                      );
                    })}
                    <td className="py-2 px-3 font-mono tabular-nums font-semibold text-primary">
                      {rowBmi ?? "-"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
