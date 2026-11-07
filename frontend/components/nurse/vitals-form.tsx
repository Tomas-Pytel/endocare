"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { getEncountersForDay } from "@/services/encounter.service";
import { getPatients } from "@/services/patient.service";
import { getObservationCodes } from "@/services/lab-order.service";
import {
  getPatientVitals,
  recordVitals,
} from "@/services/vitals.service";
import type { Patient } from "@/types/patient";
import type { Encounter } from "@/types/encounter";
import type { ObservationCode, ObservationInterpretation, VitalObservation } from "@/types/observation";
import {
  formatDate,
  formatTime,
  getLocalDateKey,
  maskRc,
} from "../../utils/formatters";
import { Activity, AlertTriangle, Check, Heart, Scale } from "lucide-react";
import {
  VitalsFormInput,
  VitalsFormValues,
  vitalsSchema,
} from "../../schemas/vitals.schema";

const VITAL_FIELD_CODES: {
  field: keyof VitalsFormValues;
  code: string;
}[] = [
  { field: "weight", code: "29463-7" },
  { field: "height", code: "8302-2" },
  { field: "sys", code: "8480-6" },
  { field: "dia", code: "8462-4" },
  { field: "pulse", code: "8867-4" },
];

type VitalHistoryGroup = {
  time: string;
  weight?: number;
  height?: number;
  sys?: number;
  dia?: number;
  pulse?: number;
  sysInterpretation?: ObservationInterpretation | null;
  diaInterpretation?: ObservationInterpretation | null;
  pulseInterpretation?: ObservationInterpretation | null;
};

type VitalHistoryResult = {
  key: string;
  observations: VitalObservation[];
  error: string | null;
};

export const VitalsForm = () => {
  const searchParams = useSearchParams();
  const encounterIdParam = searchParams.get("encounter_id");
  const parsedEncounterId =
    encounterIdParam === null ? null : Number(encounterIdParam);
  const requestedEncounterId =
    parsedEncounterId !== null &&
    Number.isSafeInteger(parsedEncounterId) &&
    parsedEncounterId > 0
      ? parsedEncounterId
      : null;
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [vitalCodes, setVitalCodes] = useState<ObservationCode[]>([]);
  const [historyResult, setHistoryResult] =
    useState<VitalHistoryResult | null>(null);
  const [activeEncId, setActiveEncId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [historyAttempt, setHistoryAttempt] = useState(0);
  const [encounterWarning, setEncounterWarning] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let isActive = true;

    void Promise.all([
      getEncountersForDay(getLocalDateKey()),
      getPatients(),
      getObservationCodes(),
    ])
      .then(([loadedEncounters, loadedPatients, loadedCodes]) => {
        if (!isActive) return;
        const activeEncounters = loadedEncounters.filter(
          (encounter) =>
            encounter.status === "arrived" ||
            encounter.status === "in_progress",
        );
        const vitalCodes = loadedCodes.filter(
          (code) => code.category === "vital-signs",
        );
        const missingCodes = VITAL_FIELD_CODES.filter(
          ({ code }) => !vitalCodes.some((item) => item.code === code),
        );
        if (missingCodes.length > 0) {
          throw new Error(
            `Chýbajú kódy vitálnych funkcií: ${missingCodes
              .map(({ code }) => code)
              .join(", ")}`,
          );
        }

        setEncounters(activeEncounters);
        setPatients(loadedPatients);
        setVitalCodes(vitalCodes);
        const requestedEncounter = activeEncounters.find(
          (encounter) => encounter.id === requestedEncounterId,
        );
        if (requestedEncounterId !== null && !requestedEncounter) {
          setActiveEncId(null);
          setEncounterWarning(
            "Návšteva z čakárne už nie je aktívna. Vyberte pacienta zo zoznamu.",
          );
        } else {
          setActiveEncId(
            requestedEncounter?.id ?? activeEncounters[0]?.id ?? null,
          );
          setEncounterWarning(null);
        }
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
  }, [loadAttempt, requestedEncounterId]);

  const currentEncounter = encounters.find((e) => e.id === activeEncId);
  const selectedPatientId = currentEncounter?.patient_id;
  const historyKey =
    selectedPatientId === undefined || activeEncId === null
      ? null
      : `${activeEncId}:${selectedPatientId}:${historyAttempt}`;
  const observations =
    historyResult?.key === historyKey ? historyResult.observations : [];
  const historyError =
    historyResult?.key === historyKey ? historyResult.error : null;
  const isHistoryLoading =
    historyKey !== null && historyResult?.key !== historyKey;
  const currentPatient = patients.find(
    (p) => p.id === currentEncounter?.patient_id,
  );

  useEffect(() => {
    if (selectedPatientId === undefined || activeEncId === null) return;

    let isActive = true;
    const key = `${activeEncId}:${selectedPatientId}:${historyAttempt}`;
    void getPatientVitals(selectedPatientId)
      .then((loadedObservations) => {
        if (isActive) {
          setHistoryResult({
            key,
            observations: loadedObservations,
            error: null,
          });
        }
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setHistoryResult({
          key,
          observations: [],
          error:
            error instanceof Error
              ? error.message
              : "Históriu vitálnych funkcií sa nepodarilo načítať.",
        });
      });

    return () => {
      isActive = false;
    };
  }, [activeEncId, selectedPatientId, historyAttempt]);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<VitalsFormInput, unknown, VitalsFormValues>({
    resolver: zodResolver(vitalsSchema),
    defaultValues: {
      weight: "",
      height: "",
      sys: "",
      dia: "",
      pulse: "",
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
      const items = VITAL_FIELD_CODES.flatMap(({ field, code }) => {
        const value = values[field];
        if (value === undefined) return [];

        const observationCode = vitalCodes.find(
          (item) => item.code === code,
        );
        if (!observationCode) {
          throw new Error(`Kód vitálnej funkcie ${code} sa nenačítal.`);
        }

        return [{ code_id: observationCode.id, value_num: value }];
      });
      if (items.length === 0) {
        toast.error("Zadajte aspoň jednu vitálnu hodnotu.");
        return;
      }

      const newObservations = await recordVitals(currentEncounter.id, items);
      const key = `${currentEncounter.id}:${currentEncounter.patient_id}:${historyAttempt}`;
      setHistoryResult((current) => ({
        key,
        observations: [
          ...newObservations,
          ...(current?.key === key ? current.observations : []),
        ],
        error: null,
      }));
      reset();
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
              onChange={(e) => {
                setActiveEncId(e.target.value ? Number(e.target.value) : null);
                setEncounterWarning(null);
                reset();
              }}
              className="text-xs rounded-md border border-border p-2 bg-white font-medium text-foreground focus:ring-2 focus:ring-[#0F766E]/40"
            >
              {encounters.length === 0 && (
                <option value="">Žiadna aktívna návšteva</option>
              )}
              {encounters.length > 0 && activeEncId === null && (
                <option value="">Vyberte pacienta</option>
              )}
              {encounters.map((enc) => {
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
                {maskRc(currentPatient.birth_number)}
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

      {encounterWarning && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          {encounterWarning}
        </div>
      )}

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
                <span className="font-bold">{bmi ? `${bmi} kg/m²` : "-"}</span>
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
            disabled={
              isSaving ||
              isLoading ||
              !currentEncounter ||
              vitalCodes.length === 0
            }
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

        {!currentPatient ? (
          <div className="py-6 text-center text-xs text-muted italic">
            Vyberte návštevu pacienta na zobrazenie histórie vitálnych funkcií.
          </div>
        ) : isHistoryLoading ? (
          <p className="py-6 text-center text-xs text-muted" role="status">
            Načítavam históriu vitálnych funkcií…
          </p>
        ) : historyError ? (
          <div
            role="alert"
            className="py-4 text-center text-xs text-rose-800"
          >
            <p>{historyError}</p>
            <button
              type="button"
              onClick={() => setHistoryAttempt((attempt) => attempt + 1)}
              className="mt-2 font-semibold underline"
            >
              Skúsiť znova
            </button>
          </div>
        ) : (
          (() => {
            const groupedMap = new Map<string, VitalHistoryGroup>();
            observations.forEach((observation) => {
              const field = VITAL_FIELD_CODES.find(
                ({ code }) => code === observation.code,
              )?.field;
              if (!field || observation.value_num === null) return;

              const timeKey = observation.effective_at;
              if (!groupedMap.has(timeKey)) {
                groupedMap.set(timeKey, { time: observation.effective_at });
              }
              const group = groupedMap.get(timeKey)!;
              group[field] = observation.value_num;
              if (field === "sys") {
                group.sysInterpretation = observation.interpretation;
              } else if (field === "dia") {
                group.diaInterpretation = observation.interpretation;
              } else if (field === "pulse") {
                group.pulseInterpretation = observation.interpretation;
              }
            });

            const groups = Array.from(groupedMap.values()).sort(
              (a, b) =>
                new Date(b.time).getTime() - new Date(a.time).getTime(),
            );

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
                      <th className="py-2.5 px-3 font-semibold">
                        Hmotnosť (kg)
                      </th>
                      <th className="py-2.5 px-3 font-semibold">Výška (cm)</th>
                      <th className="py-2.5 px-3 font-semibold">BMI</th>
                      <th className="py-2.5 px-3 font-semibold">Stav</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {groups.map((group) => {
                      const rowBmi =
                        group.weight !== undefined &&
                        group.height !== undefined &&
                        group.height > 0
                          ? (
                              group.weight /
                              Math.pow(group.height / 100, 2)
                            ).toFixed(1)
                          : "-";
                      const bpAbnormal =
                        group.sysInterpretation === "H" ||
                        group.sysInterpretation === "L" ||
                        group.diaInterpretation === "H" ||
                        group.diaInterpretation === "L";
                      const pulseAbnormal =
                        group.pulseInterpretation === "H" ||
                        group.pulseInterpretation === "L";

                      return (
                        <tr key={group.time} className="hover:bg-background">
                          <td className="py-2 px-3 font-mono tabular-nums text-foreground">
                            {formatDate(group.time)}{" "}
                            <span className="text-muted">
                              {formatTime(group.time)}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-mono font-bold tabular-nums">
                            {group.sys !== undefined &&
                            group.dia !== undefined ? (
                              <span
                                className={
                                  bpAbnormal
                                    ? "text-amber-700 font-bold"
                                    : "text-emerald-700"
                                }
                              >
                                {group.sys}/{group.dia} mm Hg
                              </span>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td
                            className={`py-2 px-3 font-mono tabular-nums ${
                              pulseAbnormal
                                ? "text-amber-700 font-bold"
                                : "text-emerald-700"
                            }`}
                          >
                            {group.pulse !== undefined
                              ? `${group.pulse} /min`
                              : "-"}
                          </td>
                          <td className="py-2 px-3 font-mono tabular-nums">
                            {group.weight !== undefined
                              ? `${group.weight.toFixed(1)} kg`
                              : "-"}
                          </td>
                          <td className="py-2 px-3 font-mono tabular-nums">
                            {group.height !== undefined
                              ? `${group.height} cm`
                              : "-"}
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
          })()
        )}
      </div>
    </div>
  );
};
