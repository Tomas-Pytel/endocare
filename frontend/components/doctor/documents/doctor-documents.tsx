"use client";

import { useEffect, useMemo, useState } from "react";
import type { ClinicalDocument } from "@/types/clinical-document";
import type { Drug, ICD10 } from "@/types/reference-data";
import { getAuthorDocuments } from "@/services/clinical-document.service";
import { getDrugs, getICD10List } from "@/services/reference-data.service";
import { useSessionUser } from "@/components/common/auth-gate";
import { DocumentHeader } from "./document-header";
import { DocumentsTable } from "./documents-table";
import { DocumentPreviewModal } from "./document-preview-modal";
import { getDocumentTitle } from "@/utils/formatters";

export const DoctorDocuments = () => {
  const sessionUser = useSessionUser();
  const [clinicalDocuments, setClinicalDocuments] = useState<
    ClinicalDocument[]
  >([]);
  const [icd10List, setIcd10List] = useState<ICD10[]>([]);
  const [drugs, setDrugs] = useState<Drug[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [selectedDocument, setSelectedDocument] =
    useState<ClinicalDocument | null>(null);

  useEffect(() => {
    let isActive = true;

    void Promise.all([
      getAuthorDocuments(Number(sessionUser.id)),
      getICD10List(),
      getDrugs(),
    ])
      .then(([loadedDocuments, loadedIcd10List, loadedDrugs]) => {
        if (!isActive) return;
        setClinicalDocuments(loadedDocuments);
        setIcd10List(loadedIcd10List);
        setDrugs(loadedDrugs);
      })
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
  }, [loadAttempt, sessionUser.id]);

  const filteredDocuments = useMemo(() => {
    const query = search.toLowerCase();
    return clinicalDocuments.filter((document) => {
      const patientName =
        `${document.patient.family_name} ${document.patient.given_name}`.toLowerCase();
      return (
        getDocumentTitle(document).toLowerCase().includes(query) ||
        patientName.includes(query)
      );
    });
  }, [clinicalDocuments, search]);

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
      {filteredDocuments.length > 0 ? (
        <DocumentsTable
          documents={filteredDocuments}
          onPreview={setSelectedDocument}
        />
      ) : (
        <p className="text-sm text-muted">
          {clinicalDocuments.length === 0
            ? "Zatiaľ nemáte žiadne záznamy."
            : "Vyhľadávaniu nezodpovedá žiadny záznam."}
        </p>
      )}
      {selectedDocument && (
        <DocumentPreviewModal
          document={selectedDocument}
          onClose={() => setSelectedDocument(null)}
          icd10List={icd10List}
          drugs={drugs}
          authorName={sessionUser.name}
        />
      )}
    </div>
  );
};
