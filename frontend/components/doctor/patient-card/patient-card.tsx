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
import type { Patient } from "@/types/patient";
import { formatDate, maskRc } from "@/utils/formatters";

interface PatientSearchState {
  key: string;
  items: Patient[];
  total_count: number;
  error: string | null;
}

export const PatientCard = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionUser = useSessionUser();
  const requestedPatientId = Number(searchParams.get("patientId"));
  const patientId =
    Number.isInteger(requestedPatientId) && requestedPatientId > 0
      ? requestedPatientId
      : null;

  const [data, setData] = useState<PatientCardData | null>(null);
  const [loadedPatientId, setLoadedPatientId] = useState<number | null>(null);
  const [loadedPatientAttempt, setLoadedPatientAttempt] = useState<
    number | null
  >(null);
  const [patientDataError, setPatientDataError] = useState<{
    patientId: number;
    attempt: number;
    message: string;
    retryable: boolean;
  } | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchState, setSearchState] = useState<PatientSearchState | null>(
    null,
  );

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

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  useEffect(() => {
    if (debouncedSearch.length < 2) return;

    let isActive = true;

    void getPatients({ search: debouncedSearch, pageSize: 10 })
      .then((response) => {
        if (!isActive) return;
        setSearchState({
          key: debouncedSearch,
          items: response.items,
          total_count: response.total_count,
          error: null,
        });
      })
      .catch(() => {
        if (!isActive) return;
        setSearchState({
          key: debouncedSearch,
          items: [],
          total_count: 0,
          error: "Pacientov sa nepodarilo vyhľadať.",
        });
      });

    return () => {
      isActive = false;
    };
  }, [debouncedSearch]);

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
  const isLoading = isPatientDataLoading;
  const loadError = patientDataLoadError;
  const showRetryButton = currentPatientDataError?.retryable ?? false;
  const trimmedSearchQuery = searchQuery.trim();
  const currentSearch =
    searchState?.key === debouncedSearch ? searchState : null;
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
          data?.observationCodes.find(
            (code) => code.id === observation.code_id,
          )?.category === "laboratory" &&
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
  }, [data?.observationCodes, patientObs]);
  const vitalsObs = patientObs.filter(
    (observation) =>
      data?.observationCodes.find(
        (code) => code.id === observation.code_id,
      )?.category === "vital-signs" &&
      observation.status !== "entered_in_error",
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
          onChange={(event) => {
            setSearchState(null);
            setDebouncedSearch("");
            setSearchQuery(event.target.value);
          }}
          placeholder="Vyhľadať pacienta (meno, rodné číslo, telefón…)"
          aria-label="Vyhľadať pacienta"
          className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-border bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F766E]/40"
        />
        {trimmedSearchQuery.length >= 2 && (
          <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-md border border-border bg-white shadow-lg">
            {currentSearch === null ? (
              <p className="px-3 py-2 text-xs text-muted">Hľadám…</p>
            ) : currentSearch.error ? (
              <p className="px-3 py-2 text-xs text-muted">
                {currentSearch.error}
              </p>
            ) : currentSearch.items.length === 0 ? (
              <p className="px-3 py-2 text-xs text-muted">
                Žiadny pacient nevyhovuje hľadaniu.
              </p>
            ) : (
              <>
                <ul>
                  {currentSearch.items.map((item) => (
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
                        {maskRc(item.birth_number)} ·{" "}
                        {formatDate(item.birth_date)}
                      </button>
                    </li>
                  ))}
                </ul>
                {currentSearch.total_count > currentSearch.items.length && (
                  <p className="px-3 py-2 text-xs text-muted">
                    Zobrazených {currentSearch.items.length} z{" "}
                    {currentSearch.total_count} – spresnite hľadanie.
                  </p>
                )}
              </>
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
            setPatientDataError(null);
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
      ) : !data ? (
        <p className="text-sm text-muted">Pacient sa nenašiel.</p>
      ) : (
        <>
          <PatientCardHeader
            patient={data.patient}
            patientConditions={patientConditions}
            latestLabMap={latestLabMap}
            observationCodes={data.observationCodes}
            icd10List={data.icd10List}
            activeEncounter={activeEncounter}
            onStartEncounter={(encounter) => {
              router.push(`/vysetrenie?encounter_id=${encounter.id}`);
            }}
          />

          <HormoneTrendChart
            observations={data.observations}
            codes={data.observationCodes}
          />

          <PatientCardTabs
            patient={data.patient}
            patientEncounters={data.encounters}
            patientLabOrders={data.labOrders}
            patientConditions={patientConditions}
            patientPresc={data.prescriptions}
            patientDocs={data.documents}
            patientObs={data.observations}
            vitalsObs={vitalsObs}
            observationCodes={data.observationCodes}
            icd10List={data.icd10List}
            drugs={data.drugs}
          />
        </>
      )}
    </div>
  );
};
