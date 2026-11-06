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
import type { AppUser, Encounter, ClinicalDocument } from "@/types/common";

interface ExaminationHeaderProps {
  currentUser: AppUser | null;
  encounter?: Encounter;
  existingDoc?: ClinicalDocument;
  isLocked: boolean;
  onExport?: () => void;
  onSaveDraft: () => void;
  onClose: () => void;
  onAddAmendment: () => void;
}

export const ExaminationHeader = ({
  currentUser,
  encounter,
  existingDoc,
  isLocked,
  onExport,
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
          Lekár: MUDr. {currentUser?.family_name} {currentUser?.given_name} ·
          Návšteva #{encounter?.id}
        </p>
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-2">
      {onExport && (
        <button
          type="button"
          onClick={onExport}
          className="px-3.5 py-2 bg-white hover:bg-slate-50 text-primary border border-primary/40 rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          title="Exportovať anamnézu a vyšetrenie do PDF alebo tlačiť"
        >
          <FileDown className="w-4 h-4" />
          <span>Export do PDF / Tlač</span>
        </button>
      )}

      {isLocked ? (
        <button
          type="button"
          onClick={onAddAmendment}
          className="px-3.5 py-2 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
        >
          <FilePlus className="w-4 h-4" />
          <span>Pridať dodatok</span>
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={onSaveDraft}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-border rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4 text-slate-500" />
            <span>Uložiť koncept</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Uzavrieť vyšetrenie</span>
          </button>
        </>
      )}
    </div>
  </div>
);
