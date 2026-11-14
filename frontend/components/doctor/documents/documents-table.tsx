import { ChevronLeft, ChevronRight, Eye } from "lucide-react";
import type { ClinicalDocument } from "@/types/clinical-document";
import {
  formatDate,
  formatTime,
  getDocumentTitle,
  maskRc,
} from "@/utils/formatters";

interface DocumentsTableProps {
  documents: ClinicalDocument[];
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPreview: (document: ClinicalDocument) => void;
}

export const DocumentsTable = ({
  documents,
  currentPage,
  totalPages,
  onPageChange,
  onPreview,
}: DocumentsTableProps) => (
  <div className="bg-white rounded-lg border border-border overflow-hidden shadow-xs">
    <table className="w-full text-xs text-left border-collapse">
      <thead>
        <tr className="bg-background text-muted border-b border-border">
          <th className="py-3 px-4 font-semibold">Dátum vystavenia</th>
          <th className="py-3 px-4 font-semibold">Názov nálezu / dokumentu</th>
          <th className="py-3 px-4 font-semibold">Pacient</th>
          <th className="py-3 px-4 font-semibold">Stav</th>
          <th className="py-3 px-4 font-semibold text-right">Akcie</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {documents.map((document) => {
          return (
            <tr
              key={document.id}
              className="hover:bg-background transition-colors"
            >
              <td className="py-3 px-4 font-mono tabular-nums text-foreground">
                {formatDate(document.signed_at ?? document.created_at)}{" "}
                <span className="text-muted">
                  {formatTime(document.signed_at ?? document.created_at)}
                </span>
              </td>
              <td className="py-3 px-4 font-semibold text-foreground">
                {getDocumentTitle(document)}
                {document.version > 1 && (
                  <span className="ml-2 text-[10px] font-normal text-muted">
                    verzia {document.version}
                  </span>
                )}
              </td>
              <td className="py-3 px-4 text-foreground">
                {document.patient.family_name} {document.patient.given_name}
                <span className="text-muted text-[11px] font-mono ml-1">
                  ({maskRc(document.patient.birth_number)})
                </span>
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
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
    {/** Table Pagination */}
    <div className="p-3 border-t border-border flex items-center justify-between text-xs text-muted">
      <div>
        Strana{" "}
        <span className="font-semibold text-foreground">{currentPage}</span> z{" "}
        <span className="font-semibold text-foreground">{totalPages}</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          className="p-1.5 border border-border rounded disabled:opacity-40 hover:bg-background cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          className="p-1.5 border border-border rounded disabled:opacity-40 hover:bg-background cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
);
