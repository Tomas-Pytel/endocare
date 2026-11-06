import React from "react";
import { FileDown, Printer, X } from "lucide-react";
import { ClinicalDocument } from "@/types/common";
import {
  formatDate,
  formatTime,
  getDocumentTitle,
} from "@/utils/formatters";

interface DocumentPreviewModalProps {
  document: ClinicalDocument;
  onClose: () => void;
  onExport: () => void;
}

export const DocumentPreviewModal = ({
  document,
  onClose,
  onExport,
}: DocumentPreviewModalProps) => (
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
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExport}
            className="px-2.5 py-1 text-xs text-primary bg-primary-light hover:bg-primary-light/80 border border-primary/30 rounded font-semibold cursor-pointer flex items-center gap-1"
            title="Stiahnuť PDF súbor"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Stiahnuť PDF</span>
          </button>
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
            Dátum: {formatDate(document.created_at)}{" "}
            {formatTime(document.created_at)}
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
          {document.content.usg && (
            <div className="pt-2 border-t border-slate-100 font-mono">
              <h4 className="font-bold text-xs uppercase text-primary mb-1">
                USG merania
              </h4>
              <p>
                Pravý lalok:{" "}
                {document.content.usg.right_lobe_vol_ml ?? "—"} mL · Ľavý
                lalok: {document.content.usg.left_lobe_vol_ml ?? "—"} mL ·
                EU-TIRADS {document.content.usg.tirads ?? "—"}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-4 border-t border-border mt-4">
        <button
          type="button"
          onClick={onExport}
          className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs cursor-pointer flex items-center gap-1.5"
        >
          <FileDown className="w-3.5 h-3.5" />
          <span>Exportovať do PDF / Tlač</span>
        </button>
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

const PreviewSection = ({
  title,
  content,
}: {
  title: string;
  content: string | null;
}) => (
  <div className="pt-2 first:pt-0 border-t first:border-t-0 border-slate-100">
    <h4 className="font-bold text-xs uppercase text-primary mb-1">{title}</h4>
    <p>{content ?? "—"}</p>
  </div>
);
