"use client";

import React, { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { getEncounters } from "@/services/encounter.service";
import { getPatients } from "@/services/patient.service";
import {
  getVitalObservations,
  recordVitals,
} from "@/services/vitals.service";
import type {
  Encounter,
  Patient,
  VitalObservation,
} from "@/types/common";
import { formatDate, formatTime, maskRc } from "../../utils/formatters";
import { Activity, AlertTriangle, Check, Heart, Scale } from "lucide-react";
import {
  VitalsFormInput,
  VitalsFormValues,
  vitalsSchema,
} from "../../schemas/vitals.schema";

export const VitalsForm = () => {
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [observations, setObservations] = useState<VitalObservation[]>([]);
  const [activeEncId, setActiveEncId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isActive = true;

    void Promise.all([
      getEncounters(),
      getPatients(),
      getVitalObservations(),
    ])
      .then(([loadedEncounters, loadedPatients, loadedObservations]) => {
        if (!isActive) return;
        setEncounters(loadedEncounters);
        setPatients(loadedPatients);
        setObservations(loadedObservations);
        setActiveEncId(
          loadedEncounters.find(
            (encounter) =>
              encounter.status === "arrived" ||
              encounter.status === "in_progress",
          )?.id ?? null,
        );
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Vitálne funkcie sa nepodarilo načítať.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [loadAttempt]);

  const waitingEncounters = encounters.filter(
    (e) => e.status === "arrived" || e.status === "in_progress",
  );
  const currentEncounter = encounters.find((e) => e.id === activeEncId);
  const currentPatient = patients.find(
    (p) => p.id === currentEncounter?.patient_id,
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<VitalsFormInput, unknown, VitalsFormValues>({
    resolver: zodResolver(vitalsSchema),
    defaultValues: {
      weight: "68.5",
      height: "168",
      sys: "125",
      dia: "78",
      pulse: "72",
    },
  });
  const { weight, height, sys, dia, pulse } = useWatch({ control });

  // Calculate BMI
  const weightNum = Number(weight);
  const heightNum = Number(height);
  const bmi =
    weightNum && heightNum && heightNum > 0
      ? (weightNum / Math.pow(heightNum / 100, 2)).toFixed(1)
      : null;

  const handleSave = async (values: VitalsFormValues) => {
    if (!currentEncounter) {
      toast.error("Vyberte pacienta s aktívnou návštevou.");
      return;
    }

    setIsSaving(true);
    try {
      const newObservations = await recordVitals(
        currentEncounter.id,
        currentEncounter.patient_id,
        values,
      );
      setObservations((current) => [...current, ...newObservations]);
      toast.success("Vitálne funkcie boli úspešne uložené.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Vitálne funkcie sa nepodarilo uložiť.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const isBpWarning =
    (Boolean(sys) && Number(sys) > 130) || (Boolean(dia) && Number(dia) > 85);
  const isPulseWarning =
    Boolean(pulse) && (Number(pulse) > 90 || Number(pulse) < 60);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {loadError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <p>{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setIsLoading(true);
              setLoadError(null);
              setLoadAttempt((attempt) => attempt + 1);
            }}
            className="mt-2 font-semibold underline"
          >
            Skúsiť znova
          </button>
        </div>
      )}
      {isLoading && (
        <p className="text-xs text-muted" role="status">
          Načítavam údaje pacienta a vitálne funkcie…
        </p>
      )}
      {/* Header */}
      <div className="bg-white rounded-lg border border-border p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              <h2 className="text-base font-bold text-foreground">
                Zápis vitálnych funkcií pacienta
              </h2>
            </div>
            <p className="text-xs text-muted mt-0.5">
              Overenie fyziologických parametrov pred lekárskym vyšetrením
            </p>
          </div>

          {/* Encounter / Patient Picker */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted font-medium">Pacient:</span>
            <select
              value={activeEncId ?? ""}
              onChange={(e) =>
                setActiveEncId(e.target.value ? Number(e.target.value) : null)
              }
              className="text-xs rounded-md border border-border p-2 bg-white font-medium text-foreground focus:ring-2 focus:ring-[#0F766E]/40"
            >
              {waitingEncounters.length === 0 && (
                <option value="">Žiadna aktívna návšteva</option>
              )}
              {waitingEncounters.map((enc) => {
                const pat = patients.find((p) => p.id === enc.patient_id);
                return (
                  <option key={enc.id} value={enc.id}>
                    {pat
                      ? `${pat.family_name} ${pat.given_name}`
                      : `Návšteva #${enc.id}`}{" "}
                    ({enc.reason || "Kontrola"})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Selected Patient Banner */}
        {currentPatient && (
          <div className="mt-4 p-3 bg-background rounded-lg border border-border flex flex-wrap items-center justify-between text-xs">
            <div>
              <span className="font-bold text-sm text-foreground">
                {currentPatient.family_name} {currentPatient.given_name}
              </span>
              <span className="text-muted ml-2 font-mono">
                nar. {formatDate(currentPatient.birth_date)} ·{" "}
                {maskRc(currentPatient.rc)}
              </span>
            </div>
            <div className="text-[11px] text-primary font-medium">
              Stav v čakárni:{" "}
              {currentEncounter?.status === "in_progress"
                ? "Vo vyšetrení"
                : "Prítomný"}
            </div>
          </div>
        )}
      </div>

      {/* Form Card */}
      <form
        onSubmit={handleSubmit(handleSave)}
        noValidate
        className="bg-white rounded-lg border border-border p-6 shadow-xs space-y-6"
      >
        {/* Antropometria: Hmotnosť, Výška, BMI */}
        <div>
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-3 flex items-center gap-2">
            <Scale className="w-4 h-4" />
            1. Antropometrické merania
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Telesná hmotnosť (kg)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  min="2"
                  max="300"
                  {...register("weight")}
                  placeholder="70.0"
                  aria-invalid={!!errors.weight}
                  className={`w-full text-xs rounded-md border p-2 font-mono tabular-nums ${
                    errors.weight
                      ? "border-rose-300 ring-1 ring-rose-300"
                      : "border-border"
                  }`}
                />
                <span className="absolute right-3 top-2 text-xs text-muted">
                  kg
                </span>
              </div>
              {errors.weight?.message && (
                <p className="text-[11px] text-danger mt-1">
                  {errors.weight.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Telesná výška (cm)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="1"
                  min="40"
                  max="250"
                  {...register("height")}
                  placeholder="170"
                  aria-invalid={!!errors.height}
                  className={`w-full text-xs rounded-md border p-2 font-mono tabular-nums ${
                    errors.height
                      ? "border-rose-300 ring-1 ring-rose-300"
                      : "border-border"
                  }`}
                />
                <span className="absolute right-3 top-2 text-xs text-muted">
                  cm
                </span>
              </div>
              {errors.height?.message && (
                <p className="text-[11px] text-danger mt-1">
                  {errors.height.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Vypočítané BMI index
              </label>
              <div className="p-2 bg-background rounded-md border border-border font-mono text-xs tabular-nums text-foreground flex items-center justify-between">
                <span className="font-bold">{bmi ? `${bmi} kg/m²` : "—"}</span>
                {bmi && (
                  <span className="text-[10px] text-muted">
                    {parseFloat(bmi) < 18.5
                      ? "Podváha"
                      : parseFloat(bmi) < 25
                        ? "Norma"
                        : parseFloat(bmi) < 30
                          ? "Nadváha"
                          : "Obezita"}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Hemodynamika: Tlak a Tep */}
        <div className="pt-3 border-t border-border">
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-3 flex items-center gap-2">
            <Heart className="w-4 h-4" />
            2. Hemodynamické parametre (krvný tlak a pulz)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Blood Pressure Pair */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-foreground mb-1">
                Krvný tlak (systolický / diastolický v mm Hg)
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="number"
                    step="1"
                    min="40"
                    max="300"
                    {...register("sys")}
                    placeholder="120"
                    aria-invalid={!!errors.sys}
                    className={`w-full text-xs rounded-md border p-2 font-mono tabular-nums ${
                      errors.sys
                        ? "border-rose-300 ring-1 ring-rose-300"
                        : "border-border"
                    }`}
                  />
                  <span className="absolute right-3 top-2 text-[10px] text-muted">
                    SYS
                  </span>
                </div>
                <span className="text-slate-400 font-bold">/</span>
                <div className="relative flex-1">
                  <input
                    type="number"
                    step="1"
                    min="20"
                    max="200"
                    {...register("dia")}
                    placeholder="80"
                    aria-invalid={!!errors.dia}
                    className={`w-full text-xs rounded-md border p-2 font-mono tabular-nums ${
                      errors.dia
                        ? "border-rose-300 ring-1 ring-rose-300"
                        : "border-border"
                    }`}
                  />
                  <span className="absolute right-3 top-2 text-[10px] text-muted">
                    DIA
                  </span>
                </div>
              </div>
              {errors.sys?.message && (
                <p className="text-[11px] text-danger mt-1">
                  {errors.sys.message}
                </p>
              )}
              {errors.dia?.message && (
                <p className="text-[11px] text-danger mt-1">
                  {errors.dia.message}
                </p>
              )}
              {isBpWarning && !errors.sys && !errors.dia && (
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#EA580C] bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>
                    Krvný tlak je zvýšený nad referenčnú normu (130/85 mm Hg)
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Tepová frekvencia (/min)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="1"
                  min="20"
                  max="250"
                  {...register("pulse")}
                  placeholder="70"
                  aria-invalid={!!errors.pulse}
                  className={`w-full text-xs rounded-md border p-2 font-mono tabular-nums ${
                    errors.pulse
                      ? "border-rose-300 ring-1 ring-rose-300"
                      : "border-border"
                  }`}
                />
                <span className="absolute right-3 top-2 text-xs text-muted">
                  /min
                </span>
              </div>
              {errors.pulse?.message && (
                <p className="text-[11px] text-danger mt-1">
                  {errors.pulse.message}
                </p>
              )}
              {isPulseWarning && !errors.pulse && (
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#EA580C] bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Tep mimo normy (60–90/min)</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <span className="text-[11px] text-muted">
            Hodnoty sa uložia do klinického záznamu a budú ihneď dostupné
            lekárovi.
          </span>
          <button
            type="submit"
            disabled={isSaving || isLoading || !currentEncounter}
            className="px-5 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>{isSaving ? "Ukladám…" : "Uložiť vitály"}</span>
          </button>
        </div>
      </form>

      {/* History of recorded vitals for this patient */}
      <div className="bg-white rounded-lg border border-border p-5 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-border mb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
              História zaznamenaných vitálnych funkcií (
              {currentPatient?.family_name} {currentPatient?.given_name})
            </h3>
          </div>
          <span className="text-[11px] text-muted">
            Uložené merania v databáze
          </span>
        </div>

        {(() => {
          const patientVitals = observations
            .filter(
              (o) =>
                o.patient_id === currentPatient?.id &&
                [5, 6, 7, 8, 9].includes(o.code_id),
            )
            .sort(
              (a, b) =>
                new Date(b.effective_at).getTime() -
                new Date(a.effective_at).getTime(),
            );

          // Group by measurement timestamp
          const groupedMap = new Map<
            string,
            {
              time: string;
              weight?: number;
              height?: number;
              sys?: number;
              dia?: number;
              pulse?: number;
            }
          >();
          patientVitals.forEach((o) => {
            const timeKey = o.effective_at.substring(0, 16); // group by minute
            if (!groupedMap.has(timeKey)) {
              groupedMap.set(timeKey, { time: o.effective_at });
            }
            const g = groupedMap.get(timeKey)!;
            if (o.code_id === 5) g.weight = o.value_num;
            if (o.code_id === 6) g.height = o.value_num;
            if (o.code_id === 7) g.sys = o.value_num;
            if (o.code_id === 8) g.dia = o.value_num;
            if (o.code_id === 9) g.pulse = o.value_num;
          });

          const groups = Array.from(groupedMap.values());

          if (groups.length === 0) {
            return (
              <div className="py-6 text-center text-xs text-muted italic">
                Pre tohto pacienta zatiaľ nie sú zaznamenané žiadne historické
                vitálne funkcie.
              </div>
            );
          }

          return (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-background text-muted border-b border-border">
                    <th className="py-2.5 px-3 font-semibold">Dátum a čas</th>
                    <th className="py-2.5 px-3 font-semibold">
                      Tlak TK (mm Hg)
                    </th>
                    <th className="py-2.5 px-3 font-semibold">Tep (/min)</th>
                    <th className="py-2.5 px-3 font-semibold">Hmotnosť (kg)</th>
                    <th className="py-2.5 px-3 font-semibold">Výška (cm)</th>
                    <th className="py-2.5 px-3 font-semibold">BMI</th>
                    <th className="py-2.5 px-3 font-semibold">Stav</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {groups.map((g, idx) => {
                    const rowBmi =
                      g.weight && g.height && g.height > 0
                        ? (g.weight / Math.pow(g.height / 100, 2)).toFixed(1)
                        : "—";
                    const bpNormal =
                      g.sys && g.dia ? g.sys <= 130 && g.dia <= 85 : true;

                    return (
                      <tr key={idx} className="hover:bg-background">
                        <td className="py-2 px-3 font-mono tabular-nums text-foreground">
                          {formatDate(g.time)}{" "}
                          <span className="text-muted">
                            {formatTime(g.time)}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-mono font-bold tabular-nums">
                          {g.sys && g.dia ? (
                            <span
                              className={
                                bpNormal
                                  ? "text-emerald-700"
                                  : "text-amber-700 font-bold"
                              }
                            >
                              {g.sys}/{g.dia} mm Hg
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums">
                          {g.pulse ? `${g.pulse} /min` : "—"}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums">
                          {g.weight ? `${g.weight.toFixed(1)} kg` : "—"}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums">
                          {g.height ? `${g.height} cm` : "—"}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums font-semibold text-primary">
                          {rowBmi}
                        </td>
                        <td className="py-2 px-3">
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Zaznamenané
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
