"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ConsentScope, Patient } from "@/types/patient";
import { Doctor } from "@/types/user";
import { Encounter } from "@/types/encounter";
import { ConfirmModal } from "@/components/common/confirm-modal";
import { useSessionUser } from "@/components/common/auth-gate";
import { PatientDetailModal } from "@/components/patients/patient-detail-modal";
import {
  PatientFilters,
  InsurerFilter,
} from "@/components/patients/patient-filters";
import { PatientFormModal } from "@/components/patients/patient-form-modal";
import { PatientsTable } from "@/components/patients/patients-table";
import {
  createPatient,
  grantPatientConsent,
  getPatients,
  updatePatient,
  withdrawPatientConsent,
} from "@/services/patient.service";
import type { PatientFormSubmission } from "@/components/patients/patient-form-modal";
import { getPatientEncounters } from "@/services/encounter.service";
import { getDoctors } from "@/services/user.service";

interface PatientListLoadState {
  key: string;
  items: Patient[];
  total_count: number;
  error: string | null;
}

export const PatientsView = () => {
  const router = useRouter();
  const sessionUser = useSessionUser();

  const [patientLoadState, setPatientLoadState] =
    useState<PatientListLoadState | null>(null);
  const [reloadAttempt, setReloadAttempt] = useState(0);
  const [detailEncounters, setDetailEncounters] = useState<Encounter[]>([]);
  const [isEncountersLoading, setIsEncountersLoading] = useState(false);
  const [encountersError, setEncountersError] = useState<string | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const isDoctor = sessionUser.role === "DOCTOR";
  const canOpenPatientCard =
    sessionUser.role === "DOCTOR" || sessionUser.role === "NURSE";
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [insurerFilter, setInsurerFilter] = useState<InsurerFilter>("all");
  const [onlyActive, setOnlyActive] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [detailPatient, setDetailPatient] = useState<Patient | null>(null);
  const [revokeConsentKey, setRevokeConsentKey] = useState<ConsentScope | null>(
    null,
  );
  const [revokeConsentPatientId, setRevokeConsentPatientId] = useState<
    number | null
  >(null);
  const pageSize = 10;
  const detailPatientId = detailPatient?.id;
  const activeFilter = onlyActive ? true : undefined;
  const insurerCode = insurerFilter === "all" ? undefined : insurerFilter;
  const requestKey = JSON.stringify({
    search: debouncedSearch,
    active: activeFilter,
    insurerCode,
    page: currentPage,
    pageSize,
    reloadAttempt,
  });
  const currentLoad =
    patientLoadState?.key === requestKey ? patientLoadState : null;
  const patients = patientLoadState?.items ?? [];
  const totalCount = patientLoadState?.total_count ?? 0;
  const isLoading = currentLoad === null;
  const visibleLoadError = currentLoad?.error ?? loadError;

  useEffect(() => {
    let isActive = true;

    void getDoctors()
      .then((loadedDoctors) => {
        if (!isActive) return;
        setDoctors(loadedDoctors);
      })
      .catch(() => {
        if (!isActive) return;
        setLoadError("Nepodarilo sa načítať údaje pacientov.");
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    void getPatients({
      search: debouncedSearch,
      active: activeFilter,
      insurerCode,
      page: currentPage,
      pageSize,
    })
      .then((response) => {
        if (!isActive) return;
        setPatientLoadState({
          key: requestKey,
          items: response.items,
          total_count: response.total_count,
          error: null,
        });
        const lastPage = Math.max(1, Math.ceil(response.total_count / pageSize));
        if (currentPage > lastPage) {
          setCurrentPage(lastPage);
        }
      })
      .catch(() => {
        if (!isActive) return;
        setPatientLoadState({
          key: requestKey,
          items: [],
          total_count: 0,
          error: "Nepodarilo sa načítať údaje pacientov.",
        });
      });

    return () => {
      isActive = false;
    };
  }, [
    debouncedSearch,
    activeFilter,
    insurerCode,
    currentPage,
    pageSize,
    reloadAttempt,
    requestKey,
  ]);

  useEffect(() => {
    if (detailPatientId === undefined) return;

    let isActive = true;

    void getPatientEncounters(detailPatientId)
      .then((loadedEncounters) => {
        if (isActive) setDetailEncounters(loadedEncounters);
      })
      .catch(() => {
        if (isActive) {
          setEncountersError("Nepodarilo sa načítať návštevy pacienta.");
        }
      })
      .finally(() => {
        if (isActive) setIsEncountersLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [detailPatientId]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const displayedDetailPatient = detailPatient
    ? (patients.find((patient) => patient.id === detailPatient.id) ??
      detailPatient)
    : null;

  const openCreateModal = () => {
    setFormError(null);
    setEditingPatient(null);
    setIsFormOpen(true);
  };

  const openEditModal = (patient: Patient) => {
    setEditingPatient(patient);
    setIsFormOpen(true);
  };

  const openDetail = (patient: Patient) => {
    setDetailEncounters([]);
    setEncountersError(null);
    setIsEncountersLoading(true);
    setDetailPatient(patient);
  };

  const closeDetail = () => {
    setDetailEncounters([]);
    setEncountersError(null);
    setIsEncountersLoading(false);
    setDetailPatient(null);
  };

  const savePatient = async ({
    editingPatient,
    data,
  }: PatientFormSubmission) => {
    setFormError(null);
    try {
      if (editingPatient) {
        await updatePatient(editingPatient.id, data);
      } else {
        await createPatient(data);
      }
      setReloadAttempt((attempt) => attempt + 1);
      setIsFormOpen(false);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Nepodarilo sa uložiť údaje pacienta.",
      );
    }
  };

  const handleGrantConsent = async (
    patient: Patient,
    consentKey: ConsentScope,
  ) => {
    setActionError(null);
    try {
      const updatedPatient = await grantPatientConsent(patient.id, consentKey);
      setPatientLoadState((currentState) =>
        currentState?.key === requestKey
          ? {
              ...currentState,
              items: currentState.items.map((currentPatient) =>
                currentPatient.id === updatedPatient.id
                  ? updatedPatient
                  : currentPatient,
              ),
            }
          : currentState,
      );
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Nepodarilo sa udeliť súhlas.",
      );
    }
  };

  const handleRequestConsentRevoke = (
    patient: Patient,
    consentKey: ConsentScope,
  ) => {
    setRevokeConsentKey(consentKey);
    setRevokeConsentPatientId(patient.id);
  };

  const confirmConsentRevoke = async () => {
    if (revokeConsentPatientId !== null && revokeConsentKey) {
      setActionError(null);
      try {
        const updatedPatient = await withdrawPatientConsent(
          revokeConsentPatientId,
          revokeConsentKey,
        );
        setPatientLoadState((currentState) =>
          currentState?.key === requestKey
            ? {
                ...currentState,
                items: currentState.items.map((patient) =>
                  patient.id === updatedPatient.id ? updatedPatient : patient,
                ),
              }
            : currentState,
        );
        setRevokeConsentKey(null);
        setRevokeConsentPatientId(null);
      } catch (error) {
        setActionError(
          error instanceof Error
            ? error.message
            : "Nepodarilo sa odvolať súhlas.",
        );
      }
    }
  };

  return (
    <div className="space-y-5">
      {visibleLoadError && (
        <p role="alert" className="text-sm text-danger">
          {visibleLoadError}
        </p>
      )}
      {actionError &&
        !isFormOpen &&
        !displayedDetailPatient &&
        revokeConsentKey === null && (
          <p role="alert" className="text-sm text-danger">
            {actionError}
          </p>
        )}
      {isLoading && (
        <p role="status" className="text-sm text-muted">
          Načítavam pacientov...
        </p>
      )}

      {/** Patient Search and Filters */}
      <PatientFilters
        count={totalCount}
        isDoctor={isDoctor}
        search={search}
        insurerFilter={insurerFilter}
        onlyActive={onlyActive}
        onSearchChange={setSearch}
        onInsurerChange={(insurer) => {
          setInsurerFilter(insurer);
          setCurrentPage(1);
        }}
        onOnlyActiveChange={(active) => {
          setOnlyActive(active);
          setCurrentPage(1);
        }}
        onCreatePatient={openCreateModal}
      />

      {/** Patient List */}
      <PatientsTable
        patients={patients}
        isLoading={isLoading}
        currentPage={currentPage}
        pageSize={pageSize}
        totalPages={totalPages}
        isDoctor={isDoctor}
        canOpenPatientCard={canOpenPatientCard}
        onPageChange={setCurrentPage}
        onOpenDetail={openDetail}
        onEdit={openEditModal}
        onOpenPatientCard={(patientId) => {
          router.push(`/pacient-karta?patientId=${patientId}`);
        }}
      />

      {/** Create and Edit Patient */}
      {isFormOpen && (
        <PatientFormModal
          patient={editingPatient}
          error={formError}
          onClose={() => setIsFormOpen(false)}
          onSave={savePatient}
        />
      )}

      {/** Patient Details */}
      {displayedDetailPatient && (
        <PatientDetailModal
          patient={displayedDetailPatient}
          encounters={detailEncounters}
          isEncountersLoading={isEncountersLoading}
          encountersError={encountersError}
          doctors={doctors}
          role={sessionUser.role}
          isDoctor={isDoctor}
          error={actionError}
          onClose={closeDetail}
          onRevokeConsent={(consentKey) =>
            handleRequestConsentRevoke(displayedDetailPatient, consentKey)
          }
          onGrantConsent={(consentKey) =>
            handleGrantConsent(displayedDetailPatient, consentKey)
          }
        />
      )}

      {/** Consent Revocation Confirmation */}
      <ConfirmModal
        isOpen={!!revokeConsentKey}
        title="Odvolanie súhlasu pacienta"
        message={
          actionError ??
          "Odvolanie súhlasu sa zaznamená s dnešným dátumom a auditnou stopou. Naozaj si želáte súhlas odvolať?"
        }
        confirmLabel="Áno, odvolať súhlas"
        cancelLabel="Zrušiť"
        isDestructive={true}
        onConfirm={confirmConsentRevoke}
        onCancel={() => {
          setRevokeConsentKey(null);
          setRevokeConsentPatientId(null);
        }}
      />
    </div>
  );
};
