"use client";

import {
  CheckCircle,
  FileDown,
  FilePlus,
  Lock,
  Save,
  Stethoscope,
} from "lucide-react";
import { formatDate } from "../../../utils/formatters";
import type { Encounter } from "@/types/encounter";
import type { ClinicalDocument } from "@/types/clinical-document";

interface ExaminationHeaderProps {
  doctorName: string;
  encounter?: Encounter;
  existingDoc?: ClinicalDocument;
  isLocked: boolean;
  isSaving: boolean;
  onExport?: () => void;
  isExporting?: boolean;
  onSaveDraft: () => void;
  onClose: () => void;
  onAddAmendment?: () => void;
}

export const ExaminationHeader = ({
  doctorName,
  encounter,
  existingDoc,
  isLocked,
  isSaving,
  onExport,
  isExporting = false,
  onSaveDraft,
  onClose,
  onAddAmendment,
}: ExaminationHeaderProps) => (
  <div className="bg-white rounded-lg border border-border p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div className="flex items-center gap-3">
      <div
        className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-white shadow-xs ${
          isLocked ? "bg-slate-700" : "bg-primary"
        }`}
      >
        {isLocked ? (
          <Lock className="w-5 h-5" />
        ) : (
          <Stethoscope className="w-5 h-5" />
        )}
      </div>
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-foreground">
            {isLocked
              ? "Uzatvorená zdravotná dokumentácia"
              : "Aktívne vyšetrenie u lekára"}
          </h2>
          {isLocked ? (
            <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono font-medium border border-slate-200">
              Uzavreté · {formatDate(existingDoc?.signed_at)}
            </span>
          ) : (
            <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-medium border border-blue-200">
              Rozpracované (Draft)
            </span>
          )}
        </div>
        <p className="text-xs text-muted">
          Lekár: {doctorName} · Návšteva #{encounter?.id}
        </p>
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-2">
      {onExport && (
        <button
          type="button"
          onClick={onExport}
          disabled={isExporting}
          className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-border rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          title="Stiahnuť uzavretý záznam ako PDF"
        >
          <FileDown className="w-4 h-4" />
          <span>{isExporting ? "Generujem PDF..." : "Stiahnuť PDF"}</span>
        </button>
      )}

      {isLocked ? (
        onAddAmendment && (
          <button
            type="button"
            onClick={onAddAmendment}
            className="px-3.5 py-2 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <FilePlus className="w-4 h-4" />
            <span>Pridať dodatok</span>
          </button>
        )
      ) : (
        <>
          <button
            type="button"
            onClick={onSaveDraft}
            disabled={isSaving}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-border rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4 text-slate-500" />
            <span>Uložiť koncept</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Uzavrieť vyšetrenie</span>
          </button>
        </>
      )}
    </div>
  </div>
);
