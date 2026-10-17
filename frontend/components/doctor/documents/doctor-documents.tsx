"use client";

import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type {
  AppUser,
  ClinicalDocument,
  Condition,
  Encounter,
  MedicationRequest,
  Observation,
  ObservationCode,
  Patient,
  ReferenceRange,
} from "@/types/common";
import {
  getClinicalDocuments,
  getConditions,
  getPrescriptions,
} from "@/services/clinical-document.service";
import { getEncounters } from "@/services/encounter.service";
import {
  getLabObservations,
  getReferenceRanges,
} from "@/services/lab-result.service";
import { getObservationCodes } from "@/services/lab-order.service";
import { getPatients } from "@/services/patient.service";
import { getVitalObservations } from "@/services/vitals.service";
import { getCurrentUser } from "@/services/user.service";
import { DocumentHeader } from "../document-header";
import { DocumentsTable } from "./documents-table";
import { DocumentPreviewModal } from "../document-preview-modal";
import { DocumentPdfExportModal } from "./document-pdf-export-modal";

export const DoctorDocuments: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [clinicalDocuments, setClinicalDocuments] = useState<
    ClinicalDocument[]
  >([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [observationCodes, setObservationCodes] = useState<ObservationCode[]>(
    [],
  );
  const [referenceRanges, setReferenceRanges] = useState<ReferenceRange[]>([]);
  const [prescriptions, setPrescriptions] = useState<MedicationRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [selectedDocument, setSelectedDocument] =
    useState<ClinicalDocument | null>(null);
  const [pdfDocument, setPdfDocument] = useState<ClinicalDocument | null>(null);

  useEffect(() => {
    let isActive = true;

    void Promise.all([
      getCurrentUser(),
      getClinicalDocuments(),
      getPatients(),
      getEncounters(),
      getConditions(),
      getVitalObservations(),
      getLabObservations(),
      getObservationCodes(),
      getReferenceRanges(),
      getPrescriptions(),
    ])
      .then(
        ([
          loadedUser,
          loadedDocuments,
          loadedPatients,
          loadedEncounters,
          loadedConditions,
          vitalObservations,
          labObservations,
          loadedObservationCodes,
          loadedReferenceRanges,
          loadedPrescriptions,
        ]) => {
          if (!isActive) return;
          setCurrentUser(loadedUser);
          setClinicalDocuments(loadedDocuments);
          setPatients(loadedPatients);
          setEncounters(loadedEncounters);
          setConditions(loadedConditions);
          setObservations([...vitalObservations, ...labObservations]);
          setObservationCodes(loadedObservationCodes);
          setReferenceRanges(loadedReferenceRanges);
          setPrescriptions(loadedPrescriptions);
        },
      )
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Dokumenty sa nepodarilo načítať.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [loadAttempt]);

  const filteredDocuments = useMemo(() => {
    const query = search.toLowerCase();
    return clinicalDocuments.filter((document) => {
      const patient = patients.find((item) => item.id === document.patient_id);
      const patientName = patient
        ? `${patient.family_name} ${patient.given_name}`.toLowerCase()
        : "";
      return (
        document.title.toLowerCase().includes(query) ||
        patientName.includes(query) ||
        document.template_code.toLowerCase().includes(query)
      );
    });
  }, [clinicalDocuments, patients, search]);

  if (isLoading) {
    return <p className="text-sm text-muted">Načítavam dokumenty...</p>;
  }

  if (loadError) {
    return (
      <div className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        <p>{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            setLoadError(null);
            setLoadAttempt((attempt) => attempt + 1);
          }}
          className="rounded border border-red-300 px-3 py-1.5 font-medium hover:bg-red-100"
        >
          Skúsiť znova
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <DocumentHeader search={search} onSearchChange={setSearch} />
      <DocumentsTable
        documents={filteredDocuments}
        patients={patients}
        onPreview={setSelectedDocument}
        onExport={setPdfDocument}
      />
      {selectedDocument && (
        <DocumentPreviewModal
          document={selectedDocument}
          onClose={() => setSelectedDocument(null)}
          onExport={() => setPdfDocument(selectedDocument)}
        />
      )}
      {pdfDocument &&
        (() => {
          const patient = patients.find(
            (item) => item.id === pdfDocument.patient_id,
          );
          if (!patient) return null;
          return (
            <DocumentPdfExportModal
              document={pdfDocument}
              patient={patient}
              doctor={currentUser}
              encounters={encounters}
              conditions={conditions}
              observations={observations}
              observationCodes={observationCodes}
              referenceRanges={referenceRanges}
              prescriptions={prescriptions}
              onClose={() => setPdfDocument(null)}
              onExportSuccess={toast.success}
            />
          );
        })()}
    </div>
  );
};
