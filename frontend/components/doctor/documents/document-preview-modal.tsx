import React from "react";
import { useState } from "react";
import { FileDown, Printer, X } from "lucide-react";
import type { ClinicalDocument } from "@/types/clinical-document";
import type { Drug, ICD10 } from "@/types/reference-data";
import { getPatient } from "@/services/patient.service";
import { downloadDocumentPdf } from "@/utils/pdf-export";
import { toast } from "sonner";
import { formatDate, formatTime, getDocumentTitle } from "@/utils/formatters";

interface DocumentPreviewModalProps {
  document: ClinicalDocument;
  onClose: () => void;
  icd10List: ICD10[];
  drugs: Drug[];
  authorName: string | null;
}

export const DocumentPreviewModal = ({
  document,
  onClose,
  icd10List,
  drugs,
  authorName,
}: DocumentPreviewModalProps) => {
  const [isExporting, setIsExporting] = useState(false);

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    try {
      const patient = await getPatient(document.patient_id);
      await downloadDocumentPdf({
        patient,
        document,
        authorName,
        icd10List,
        drugs,
      });
      toast.success("PDF bolo stiahnuté.");
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "PDF sa nepodarilo vytvoriť.",
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-lg border border-border shadow-xl max-w-2xl w-full p-6 my-8 animate-in fade-in">
        <div className="flex items-start justify-between pb-3 border-b border-border mb-4">
          <div>
            <h3 className="text-base font-bold text-foreground">
              {getDocumentTitle(document)}
            </h3>
            <div className="text-xs text-muted font-mono mt-0.5">
              ID záznamu: #{document.id} · Verzia {document.version}
            </div>
            <div className="text-xs text-muted mt-0.5">
              Pacient: {document.patient.given_name}{" "}
              {document.patient.family_name}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="p-1.5 text-slate-600 hover:text-primary hover:bg-primary-light/50 border border-border rounded cursor-pointer"
              title="Tlačiť nález"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 text-xs">
          <div className="p-3 bg-background rounded-lg border border-border flex justify-between font-mono">
            <div>
              Dátum: {formatDate(document.signed_at ?? document.created_at)}{" "}
              {formatTime(document.signed_at ?? document.created_at)}
            </div>
            <div>Stav: {document.status.toUpperCase()}</div>
          </div>
          <div className="space-y-3 p-4 bg-white border border-border rounded-md leading-relaxed text-foreground">
            <PreviewSection
              title="Anamnéza"
              content={document.content.anamnesis}
            />
            <PreviewSection
              title="Objektívny nález"
              content={document.content.objective}
            />
            <PreviewSection
              title="Zhodnotenie"
              content={document.content.evaluation}
            />
            <PreviewSection
              title="Odporúčania"
              content={document.content.recommendations}
            />
            <PreviewSection
              title="Diagnózy"
              content={
                document.icd10_ids.length > 0
                  ? document.icd10_ids
                      .map((id) => {
                        const diagnosis = icd10List.find(
                          (item) => item.id === id,
                        );
                        return diagnosis
                          ? `${diagnosis.code} – ${diagnosis.display_sk}`
                          : `Neznámy kód (${id})`;
                      })
                      .join("\n")
                  : "—"
              }
            />
            <PreviewSection
              title="Predpísané lieky"
              content={
                document.prescriptions.length > 0
                  ? document.prescriptions
                      .map((prescription) => {
                        const drug = drugs.find(
                          (item) => item.id === prescription.drug_id,
                        );
                        const chronicLabel = prescription.is_chronic
                          ? " (chronická liečba)"
                          : "";
                        const repeatLabel =
                          prescription.previous_request_id !== null
                            ? " · opakovaný predpis"
                            : "";
                        return `${drug?.name ?? `Neznámy liek (${prescription.drug_id})`} – ${prescription.dosage_text}, ${prescription.packs} bal.${chronicLabel}${repeatLabel}`;
                      })
                      .join("\n")
                  : "—"
              }
            />
            {document.content.usg && (
              <div className="pt-2 border-t border-slate-100 font-mono">
                <h4 className="font-bold text-xs uppercase text-primary mb-1">
                  USG merania
                </h4>
                <p>
                  Pravý lalok: {document.content.usg.right_lobe_vol_ml ?? "—"}{" "}
                  mL · Ľavý lalok:{" "}
                  {document.content.usg.left_lobe_vol_ml ?? "—"} mL · EU-TIRADS{" "}
                  {document.content.usg.tirads ?? "—"}
                </p>
                {document.content.usg.findings !== null && (
                  <p>Nález: {document.content.usg.findings}</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border mt-4">
          {document.status === "final" && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExporting}
              className="px-4 py-2 text-xs font-medium text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
            >
              <FileDown className="w-4 h-4" />
              {isExporting ? "Generujem PDF..." : "Stiahnuť PDF"}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 cursor-pointer"
          >
            Zavrieť
          </button>
        </div>
      </div>
    </div>
  );
};

const PreviewSection = ({
  title,
  content,
}: {
  title: string;
  content: string | null;
}) => (
  <div className="pt-2 first:pt-0 border-t first:border-t-0 border-slate-100">
    <h4 className="font-bold text-xs uppercase text-primary mb-1">{title}</h4>
    <p className="whitespace-pre-line">{content ?? "—"}</p>
  </div>
);
