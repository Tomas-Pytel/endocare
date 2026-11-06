"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { ApiError } from "@/lib/api";
import { HormoneTrendChart } from "./hormone-trend-chart";
import { PatientCardHeader } from "@/components/doctor/patient-card/patient-card-header";
import { PatientCardTabs } from "./patient-card-tabs";
import { useSessionUser } from "@/components/common/auth-gate";
import {
  getPatientCardData,
  type PatientCardData,
} from "@/services/patient-card.service";
import { getPatients } from "@/services/patient.service";
import type { Patient } from "@/types/common";
import {
  formatDate,
  maskRc,
  matchesPatientSearch,
} from "@/utils/formatters";

export const PatientCard = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionUser = useSessionUser();
  const requestedPatientId = Number(searchParams.get("patientId"));
  const patientId =
    Number.isInteger(requestedPatientId) && requestedPatientId > 0
      ? requestedPatientId
      : null;

  const [patients, setPatients] = useState<Patient[]>([]);
  const [data, setData] = useState<PatientCardData | null>(null);
  const [loadedPatientId, setLoadedPatientId] = useState<number | null>(null);
  const [loadedPatientAttempt, setLoadedPatientAttempt] = useState<
    number | null
  >(null);
  const [isPatientsLoading, setIsPatientsLoading] = useState(true);
  const [patientsLoadError, setPatientsLoadError] = useState<string | null>(
    null,
  );
  const [patientDataError, setPatientDataError] = useState<{
    patientId: number;
    attempt: number;
    message: string;
    retryable: boolean;
  } | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let isActive = true;

    void getPatients()
      .then((loadedPatients) => {
        if (!isActive) return;
        setPatients(loadedPatients);
        setPatientsLoadError(null);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setPatientsLoadError(
          error instanceof Error
            ? error.message
            : "Zoznam pacientov sa nepodarilo načítať.",
        );
      })
      .finally(() => {
        if (isActive) setIsPatientsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [loadAttempt]);

  useEffect(() => {
    if (patientId === null) return;

    let isActive = true;

    void getPatientCardData(patientId)
      .then((loadedData) => {
        if (!isActive) return;
        setData(loadedData);
        setLoadedPatientId(patientId);
        setLoadedPatientAttempt(loadAttempt);
        setPatientDataError(null);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadedPatientId(patientId);
        setLoadedPatientAttempt(loadAttempt);
        const isNotFound = error instanceof ApiError && error.status === 404;
        const isForbidden = error instanceof ApiError && error.status === 403;
        setPatientDataError({
          patientId,
          attempt: loadAttempt,
          message: isNotFound
            ? "Pacient sa nenašiel."
            : isForbidden
              ? "Na zobrazenie karty pacienta nemáte oprávnenie."
              : error instanceof Error
                ? error.message
                : "Kartu pacienta sa nepodarilo načítať.",
          retryable: !isNotFound && !isForbidden,
        });
      });

    return () => {
      isActive = false;
    };
  }, [patientId, loadAttempt]);

  const isPatientDataCurrent =
    patientId === null ||
    (patientId === loadedPatientId && loadAttempt === loadedPatientAttempt);
  const currentPatientDataError =
    patientId !== null &&
    patientDataError?.patientId === patientId &&
    patientDataError.attempt === loadAttempt
      ? patientDataError
      : null;
  const patientDataLoadError = currentPatientDataError?.message ?? null;
  const isPatientDataLoading =
    patientId !== null && !isPatientDataCurrent && !patientDataLoadError;
  const isLoading =
    isPatientsLoading ||
    isPatientDataLoading;
  const loadError = patientDataLoadError ?? patientsLoadError;
  const showRetryButton = currentPatientDataError
    ? currentPatientDataError.retryable
    : patientsLoadError !== null;
  const patient = patients.find((item) => item.id === patientId);
  const trimmedSearchQuery = searchQuery.trim();
  const searchResults = useMemo(
    () =>
      trimmedSearchQuery.length >= 2 && !isPatientsLoading
        ? patients
            .filter((item) => matchesPatientSearch(item, trimmedSearchQuery))
            .slice(0, 10)
        : [],
    [isPatientsLoading, patients, trimmedSearchQuery],
  );
  const patientConditions = useMemo(
    () =>
      data?.conditions.filter(
        (condition) => condition.clinical_status === "active",
      ) ?? [],
    [data],
  );
  const patientObs = useMemo(() => data?.observations ?? [], [data]);
  const latestLabMap = useMemo(() => {
    const latestObservations = new Map<number, (typeof patientObs)[number]>();
    [...patientObs]
      .filter(
        (observation) =>
          [1, 2, 3, 4].includes(observation.code_id) &&
          observation.status !== "entered_in_error",
      )
      .sort((first, second) => {
        const firstTime = Math.max(
          new Date(first.issued_at || 0).getTime(),
          new Date(first.effective_at).getTime(),
        );
        const secondTime = Math.max(
          new Date(second.issued_at || 0).getTime(),
          new Date(second.effective_at).getTime(),
        );
        return firstTime - secondTime;
      })
      .forEach((observation) =>
        latestObservations.set(observation.code_id, observation),
      );
    return latestObservations;
  }, [patientObs]);
  const latestLabs = Array.from(latestLabMap.values());
  const vitalsObs = patientObs.filter((item) =>
    [5, 6, 7, 8, 9].includes(item.code_id),
  );
  const doctorId = Number(sessionUser.id);
  const activeEncounter = data?.encounters.find(
    (item) =>
      (item.status === "arrived" || item.status === "in_progress") &&
      item.doctor_id === doctorId,
  );

  const patientSearch = (
    <div className="bg-white rounded-lg border border-border p-4 shadow-xs">
      <div className="relative min-w-60">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Vyhľadať pacienta (meno, rodné číslo, telefón…)"
          aria-label="Vyhľadať pacienta"
          className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-border bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F766E]/40"
        />
        {trimmedSearchQuery.length >= 2 && !isPatientsLoading && (
          <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-md border border-border bg-white shadow-lg">
            {searchResults.length === 0 ? (
              <p className="px-3 py-2 text-xs text-muted">
                Žiadny pacient nevyhovuje hľadaniu.
              </p>
            ) : (
              <ul>
                {searchResults.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        router.replace(
                          `/pacient-karta?patientId=${item.id}`,
                        );
                        setSearchQuery("");
                      }}
                      className="w-full px-3 py-2 text-left text-xs text-foreground hover:bg-background"
                    >
                      {item.family_name} {item.given_name} ·{" "}
                      {maskRc(item.birth_number)} · {formatDate(item.birth_date)}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
  const retryPanel = loadError ? (
    <div className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <p>{loadError}</p>
      {showRetryButton && (
        <button
          type="button"
          onClick={() => {
            setPatientsLoadError(null);
            setPatientDataError(null);
            setIsPatientsLoading(true);
            setLoadAttempt((attempt) => attempt + 1);
          }}
          className="rounded border border-red-300 px-3 py-1.5 font-medium hover:bg-red-100"
        >
          Skúsiť znova
        </button>
      )}
    </div>
  ) : null;

  return (
    <div className="space-y-5">
      {patientSearch}
      {!patientId ? (
        <>
          <p className="text-sm text-muted">
            Vyhľadajte pacienta, ktorého kartu chcete zobraziť.
          </p>
          {retryPanel}
        </>
      ) : loadError ? (
        retryPanel
      ) : isLoading ? (
        <p className="text-sm text-muted">Načítavam kartu pacienta...</p>
      ) : !patient || !data ? (
        <p className="text-sm text-muted">Pacient sa nenašiel.</p>
      ) : (
        <>
          <PatientCardHeader
            patient={patient}
            patientConditions={patientConditions}
            latestLabMap={latestLabMap}
            latestLabs={latestLabs}
            observationCodes={data.observationCodes}
            referenceRanges={data.referenceRanges}
            icd10List={data.icd10List}
            activeEncounter={activeEncounter}
            onStartEncounter={(encounter) => {
              router.push(`/vysetrenie?encounter_id=${encounter.id}`);
            }}
          />

          <HormoneTrendChart
            observations={data.observations}
            codes={data.observationCodes}
            referenceRanges={data.referenceRanges}
          />

          <PatientCardTabs
            patient={patient}
            patientEncounters={data.encounters}
            patientLabOrders={data.labOrders}
            patientConditions={patientConditions}
            patientPresc={data.prescriptions}
            patientDocs={data.documents}
            patientObs={data.observations}
            vitalsObs={vitalsObs}
            latestLabMap={latestLabMap}
            observationCodes={data.observationCodes}
            referenceRanges={data.referenceRanges}
            icd10List={data.icd10List}
            drugs={data.drugs}
          />
        </>
      )}
    </div>
  );
};
