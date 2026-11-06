"use client";

import React from "react";
import type { VitalObservation } from "@/types/common";
import { formatDate, formatTime } from "../../../utils/formatters";

interface PatientCardVitalsProps {
  observations: VitalObservation[];
}

export const PatientCardVitals = ({ observations }: PatientCardVitalsProps) => {
  const latestVitals = new Map<number, VitalObservation>();
  const sortedObservations = [...observations].sort(
    (first, second) =>
      new Date(first.effective_at).getTime() -
      new Date(second.effective_at).getTime(),
  );
  sortedObservations.forEach((observation) =>
    latestVitals.set(observation.code_id, observation),
  );

  const weight = latestVitals.get(5);
  const height = latestVitals.get(6);
  const systolic = latestVitals.get(7);
  const diastolic = latestVitals.get(8);
  const pulse = latestVitals.get(9);
  const bmi =
    weight?.value_num !== null &&
    weight?.value_num !== undefined &&
    height?.value_num !== null &&
    height?.value_num !== undefined &&
    height.value_num > 0
      ? (weight.value_num / Math.pow(height.value_num / 100, 2)).toFixed(1)
      : null;

  const groupedVitals = new Map<
    string,
    {
      time: string;
      weight?: number;
      height?: number;
      systolic?: number;
      diastolic?: number;
      pulse?: number;
    }
  >();
  sortedObservations.forEach((observation) => {
    const timeKey = observation.effective_at.substring(0, 16);
    if (!groupedVitals.has(timeKey))
      groupedVitals.set(timeKey, { time: observation.effective_at });
    const group = groupedVitals.get(timeKey);
    if (!group || observation.value_num === null) return;
    if (observation.code_id === 5) group.weight = observation.value_num;
    if (observation.code_id === 6) group.height = observation.value_num;
    if (observation.code_id === 7) group.systolic = observation.value_num;
    if (observation.code_id === 8) group.diastolic = observation.value_num;
    if (observation.code_id === 9) group.pulse = observation.value_num;
  });
  const history = Array.from(groupedVitals.values()).reverse();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
          Prehľad vitálnych funkcií pacienta
        </h4>
        <span className="text-xs text-muted">Antropometria a hemodynamika</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-background rounded-lg border border-border">
          <div className="text-xs text-muted">Krvný tlak</div>
          <div className="text-lg font-bold font-mono text-foreground mt-1 tabular-nums">
            {systolic?.value_num !== null &&
            systolic?.value_num !== undefined &&
            diastolic?.value_num !== null &&
            diastolic?.value_num !== undefined
              ? `${systolic.value_num}/${diastolic.value_num} mm Hg`
              : "-"}
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
            Norma: 90–130 / 60–85
          </div>
        </div>
        <div className="p-3 bg-background rounded-lg border border-border">
          <div className="text-xs text-muted">Tepová frekvencia</div>
          <div className="text-lg font-bold font-mono text-foreground mt-1 tabular-nums">
            {pulse?.value_num !== null && pulse?.value_num !== undefined
              ? `${pulse.value_num} /min`
              : "-"}
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
            Norma: 60–90 /min
          </div>
        </div>
        <div className="p-3 bg-background rounded-lg border border-border">
          <div className="text-xs text-muted">Telesná hmotnosť</div>
          <div className="text-lg font-bold font-mono text-foreground mt-1 tabular-nums">
            {weight?.value_num !== null && weight?.value_num !== undefined
              ? `${weight.value_num.toFixed(1)} kg`
              : "-"}
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
            Výška:{" "}
            {height?.value_num !== null && height?.value_num !== undefined
              ? height.value_num
              : "-"}{" "}
            cm
          </div>
        </div>
        <div className="p-3 bg-background rounded-lg border border-border">
          <div className="text-xs text-muted">Body Mass Index (BMI)</div>
          <div className="text-lg font-bold font-mono text-primary mt-1 tabular-nums">
            {bmi ? `${bmi} kg/m²` : "-"}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            {bmi && parseFloat(bmi) < 25 ? "Optimálna hmotnosť" : "Zvýšené"}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-border overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="bg-background text-muted border-b border-border">
              <th className="py-2.5 px-3 font-semibold">Dátum merania</th>
              <th className="py-2.5 px-3 font-semibold">TK (mm Hg)</th>
              <th className="py-2.5 px-3 font-semibold">Tep (/min)</th>
              <th className="py-2.5 px-3 font-semibold">Hmotnosť (kg)</th>
              <th className="py-2.5 px-3 font-semibold">Výška (cm)</th>
              <th className="py-2.5 px-3 font-semibold">BMI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {history.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-6 text-center text-slate-400 italic"
                >
                  Zatiaľ žiadne zaznamenané vitály.
                </td>
              </tr>
            ) : (
              history.map((group, index) => {
                const rowBmi =
                  group.weight !== undefined &&
                  group.height !== undefined &&
                  group.height > 0
                    ? (group.weight / Math.pow(group.height / 100, 2)).toFixed(
                        1,
                      )
                    : "-";
                return (
                  <tr key={index} className="hover:bg-background">
                    <td className="py-2 px-3 font-mono tabular-nums text-foreground">
                      {formatDate(group.time)}{" "}
                      <span className="text-muted">
                        {formatTime(group.time)}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-mono font-bold tabular-nums">
                      {group.systolic !== undefined &&
                      group.diastolic !== undefined
                        ? `${group.systolic}/${group.diastolic}`
                        : "-"}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums">
                      {group.pulse ?? "-"}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums">
                      {group.weight !== undefined
                        ? `${group.weight.toFixed(1)} kg`
                        : "-"}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums">
                      {group.height !== undefined ? `${group.height} cm` : "-"}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums font-semibold text-primary">
                      {rowBmi}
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
