"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ConsentScope, Doctor, Patient } from "@/types/common";
import { formatDate } from "@/utils/formatters";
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
import { getEncounters } from "@/services/encounter.service";
import { getDoctors } from "@/services/user.service";

export const PatientsView = () => {
  const router = useRouter();
  const sessionUser = useSessionUser();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [encounters, setEncounters] = useState<
    Awaited<ReturnType<typeof getEncounters>>
  >([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const isDoctor = sessionUser.role === "DOCTOR";
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [insurerFilter, setInsurerFilter] = useState<InsurerFilter>("all");
  const [onlyActive, setOnlyActive] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [detailPatient, setDetailPatient] = useState<Patient | null>(null);
  const [revokeConsentKey, setRevokeConsentKey] = useState<
    ConsentScope | null
  >(null);
  const [revokeConsentPatientId, setRevokeConsentPatientId] = useState<
    number | null
  >(null);
  const [pdfPatient, setPdfPatient] = useState<Patient | null>(null);
  const pageSize = 10;

  useEffect(() => {
    let isActive = true;

    void Promise.all([getPatients(), getEncounters(), getDoctors()])
      .then(([loadedPatients, loadedEncounters, loadedDoctors]) => {
        if (!isActive) return;
        setPatients(loadedPatients);
        setEncounters(loadedEncounters);
        setDoctors(loadedDoctors);
      })
      .catch(() => {
        if (!isActive) return;
        setLoadError("Nepodarilo sa načítať údaje pacientov.");
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const filteredPatients = useMemo(
    () =>
      patients.filter((patient) => {
        if (onlyActive && !patient.active) return false;
        if (insurerFilter !== "all" && patient.insurer_code !== insurerFilter)
          return false;
        if (!debouncedSearch) return true;

        const query = debouncedSearch.toLowerCase();
        const fullName =
          `${patient.family_name} ${patient.given_name}`.toLowerCase();
        const cleanedRc = (patient.birth_number ?? "").replace(/[/ ]/g, "");
        const cleanedQuery = query.replace(/[/ ]/g, "");
        const matchesName =
          fullName.includes(query) ||
          patient.given_name.toLowerCase().includes(query);
        const matchesRc = cleanedRc.includes(cleanedQuery);
        const matchesPhone = patient.phone?.includes(query);
        const matchesBirthDate = formatDate(patient.birth_date)
          .toLowerCase()
          .includes(query);
        return matchesName || matchesRc || matchesPhone || matchesBirthDate;
      }),
    [patients, debouncedSearch, insurerFilter, onlyActive],
  );

  const totalPages = Math.ceil(filteredPatients.length / pageSize) || 1;
  const paginatedPatients = filteredPatients.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const displayedDetailPatient = detailPatient
    ? (patients.find((patient) => patient.id === detailPatient.id) ??
      detailPatient)
    : null;

  const openCreateModal = () => {
    setEditingPatient(null);
    setIsFormOpen(true);
  };

  const openEditModal = (patient: Patient) => {
    setEditingPatient(patient);
    setIsFormOpen(true);
  };

  const openPdfExport = (patient: Patient) => {
    setPdfPatient(patient);
  };

  const closePdfExport = () => {
    setPdfPatient(null);
  };

  const savePatient = async ({ editingPatient, data }: PatientFormSubmission) => {
    setActionError(null);
    try {
      const savedPatient = editingPatient
        ? await updatePatient(editingPatient.id, data)
        : await createPatient(data);
      setPatients((currentPatients) =>
        editingPatient
          ? currentPatients.map((patient) =>
              patient.id === savedPatient.id ? savedPatient : patient,
            )
          : [savedPatient, ...currentPatients],
      );
      setIsFormOpen(false);
    } catch (error) {
      setActionError(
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
      setPatients((currentPatients) =>
        currentPatients.map((currentPatient) =>
          currentPatient.id === updatedPatient.id
            ? updatedPatient
            : currentPatient,
        ),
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
        setPatients((currentPatients) =>
          currentPatients.map((patient) =>
            patient.id === updatedPatient.id ? updatedPatient : patient,
          ),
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
      {loadError && (
        <p role="alert" className="text-sm text-danger">
          {loadError}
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
        count={filteredPatients.length}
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
        patients={paginatedPatients}
        currentPage={currentPage}
        totalPages={totalPages}
        isDoctor={isDoctor}
        onPageChange={setCurrentPage}
        onOpenDetail={setDetailPatient}
        onEdit={openEditModal}
        onExportPdf={openPdfExport}
        onOpenPatientCard={(patientId) => {
          router.push(`/pacient-karta?patientId=${patientId}`);
        }}
      />

      {/** Create and Edit Patient */}
      {isFormOpen && (
        <PatientFormModal
          patient={editingPatient}
          error={actionError}
          onClose={() => setIsFormOpen(false)}
          onSave={savePatient}
        />
      )}

      {/** Patient Details */}
      {displayedDetailPatient && (
        <PatientDetailModal
          patient={displayedDetailPatient}
          encounters={encounters.filter(
            (encounter) => encounter.patient_id === displayedDetailPatient.id,
          )}
          doctors={doctors}
          role={sessionUser.role}
          isDoctor={isDoctor}
          error={actionError}
          onClose={() => setDetailPatient(null)}
          onExportPdf={() => openPdfExport(displayedDetailPatient)}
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

      {/** Pdf export */}
    </div>
  );
};
