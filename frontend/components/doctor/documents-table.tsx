import React from "react";
import { Eye, FileDown } from "lucide-react";
import { ClinicalDocument, Patient } from "@/types/common";
import { formatDate, formatTime, maskRc } from "@/utils/formatters";

interface DocumentsTableProps {
  documents: ClinicalDocument[];
  patients: Patient[];
  onPreview: (document: ClinicalDocument) => void;
  onExport: (document: ClinicalDocument) => void;
}

export const DocumentsTable: React.FC<DocumentsTableProps> = ({
  documents,
  patients,
  onPreview,
  onExport,
}) => (
  <div className="bg-white rounded-lg border border-border overflow-hidden shadow-xs">
    <table className="w-full text-xs text-left border-collapse">
      <thead>
        <tr className="bg-background text-muted border-b border-border">
          <th className="py-3 px-4 font-semibold">Dátum vystavenia</th>
          <th className="py-3 px-4 font-semibold">Názov nálezu / dokumentu</th>
          <th className="py-3 px-4 font-semibold">Pacient</th>
          <th className="py-3 px-4 font-semibold">Šablóna</th>
          <th className="py-3 px-4 font-semibold">Stav</th>
          <th className="py-3 px-4 font-semibold text-right">Akcie</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {documents.map((document) => {
          const patient = patients.find(
            (item) => item.id === document.patient_id,
          );

          return (
            <tr
              key={document.id}
              className="hover:bg-background transition-colors"
            >
              <td className="py-3 px-4 font-mono tabular-nums text-foreground">
                {formatDate(document.created_at)}{" "}
                <span className="text-muted">
                  {formatTime(document.created_at)}
                </span>
              </td>
              <td className="py-3 px-4 font-semibold text-foreground">
                {document.title}
                {document.previous_id && (
                  <span className="ml-2 text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                    Dodatok
                  </span>
                )}
              </td>
              <td className="py-3 px-4 text-foreground">
                {patient ? `${patient.family_name} ${patient.given_name}` : "—"}
                <span className="text-muted text-[11px] font-mono ml-1">
                  ({maskRc(patient?.rc || "")})
                </span>
              </td>
              <td className="py-3 px-4 font-mono text-muted">
                {document.template_code}
              </td>
              <td className="py-3 px-4">
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                    document.status === "final"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-blue-50 text-blue-700 border border-blue-200"
                  }`}
                >
                  {document.status === "final"
                    ? "Uzavretý (Final)"
                    : "Koncept (Draft)"}
                </span>
              </td>
              <td className="py-3 px-4 text-right">
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => onPreview(document)}
                    className="px-2.5 py-1 text-slate-600 hover:text-primary hover:bg-primary-light/50 border border-border rounded text-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Náhľad</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onExport(document)}
                    className="px-2.5 py-1 text-primary hover:bg-primary-light bg-primary-light/40 border border-primary/30 rounded text-xs transition-colors cursor-pointer inline-flex items-center gap-1 font-medium"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);
