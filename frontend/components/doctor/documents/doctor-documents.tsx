"use client";

import { useEffect, useState } from "react";
import type { ClinicalDocument } from "@/types/clinical-document";
import { getMyDocuments } from "@/services/clinical-document.service";
import { useSessionUser } from "@/components/common/auth-gate";
import { DocumentHeader } from "./document-header";
import { DocumentsTable } from "./documents-table";
import { DocumentPreviewModal } from "./document-preview-modal";

interface DocumentListLoadState {
  key: string;
  items: ClinicalDocument[];
  total_count: number;
  error: string | null;
}

export const DoctorDocuments = () => {
  const sessionUser = useSessionUser();
  const [loadState, setLoadState] = useState<DocumentListLoadState | null>(
    null,
  );
  const [reloadAttempt, setReloadAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedDocument, setSelectedDocument] =
    useState<ClinicalDocument | null>(null);
  const pageSize = 10;
  const requestKey = JSON.stringify({
    search: debouncedSearch,
    page: currentPage,
    pageSize,
    reloadAttempt,
  });
  const currentLoad =
    loadState?.key === requestKey ? loadState : null;
  const documents = currentLoad?.items ?? [];
  const totalCount = currentLoad?.total_count ?? 0;
  const isLoading = loadState?.key !== requestKey;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  useEffect(() => {
    let isActive = true;

    void getMyDocuments({
      search: debouncedSearch,
      page: currentPage,
      pageSize,
    })
      .then((response) => {
        if (!isActive) return;
        setLoadState({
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
      .catch((error: unknown) => {
        if (!isActive) return;
        setLoadState({
          key: requestKey,
          items: [],
          total_count: 0,
          error:
            error instanceof Error
              ? error.message
              : "Dokumenty sa nepodarilo načítať.",
        });
      });

    return () => {
      isActive = false;
    };
  }, [debouncedSearch, currentPage, pageSize, reloadAttempt, requestKey]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  return (
    <div className="space-y-5">
      <DocumentHeader search={search} onSearchChange={setSearch} />
      {isLoading ? (
        <p role="status" className="text-sm text-muted">
          Načítavam dokumenty...
        </p>
      ) : currentLoad?.error ? (
        <div className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p>{currentLoad.error}</p>
          <button
            type="button"
            onClick={() => setReloadAttempt((attempt) => attempt + 1)}
            className="rounded border border-red-300 px-3 py-1.5 font-medium hover:bg-red-100"
          >
            Skúsiť znova
          </button>
        </div>
      ) : documents.length > 0 ? (
        <DocumentsTable
          documents={documents}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onPreview={setSelectedDocument}
        />
      ) : (
        <p className="text-sm text-muted">
          {debouncedSearch
            ? "Vyhľadávaniu nezodpovedá žiadny záznam."
            : "Zatiaľ nemáte žiadne záznamy."}
        </p>
      )}
      {selectedDocument && (
        <DocumentPreviewModal
          document={selectedDocument}
          onClose={() => setSelectedDocument(null)}
          authorName={sessionUser.name}
        />
      )}
    </div>
  );
};
