"use client";

import { Patient } from "@/types/patient";
import {
  formatDate,
  getInsurerName,
  getSexLabel,
  maskRc,
} from "../../utils/formatters";
import { ChevronLeft, ChevronRight, Edit, Eye } from "lucide-react";

interface PatientsTableProps {
  patients: Patient[];
  isLoading: boolean;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  isDoctor: boolean;
  canOpenPatientCard: boolean;
  onPageChange: (page: number) => void;
  onOpenDetail: (patient: Patient) => void;
  onEdit: (patient: Patient) => void;
  onOpenPatientCard: (patientId: number) => void;
}

export const PatientsTable = ({
  patients,
  isLoading,
  currentPage,
  totalPages,
  pageSize,
  isDoctor,
  canOpenPatientCard,
  onPageChange,
  onOpenDetail,
  onEdit,
  onOpenPatientCard,
}: PatientsTableProps) => (
  <div className="bg-white rounded-lg border border-border overflow-hidden shadow-xs">
    {/** Patient Records */}
    <div className="overflow-x-auto">
      <table className="w-full text-xs text-left border-collapse">
        <thead>
          <tr className="bg-background text-muted border-b border-border">
            <th className="py-3 px-4 font-semibold w-12 text-center">#</th>
            <th className="py-3 px-4 font-semibold">Priezvisko a meno</th>
            <th className="py-3 px-4 font-semibold">Dátum narodenia</th>
            <th className="py-3 px-4 font-semibold">Rodné číslo</th>
            <th className="py-3 px-4 font-semibold">Pohlavie</th>
            <th className="py-3 px-4 font-semibold">Poisťovňa</th>
            <th className="py-3 px-4 font-semibold">Telefón</th>
            <th className="py-3 px-4 font-semibold text-right">Akcie</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {patients.length === 0 ? (
            <tr>
              <td colSpan={8} className="py-12 text-center text-muted">
                {isLoading
                  ? "Načítavam pacientov..."
                  : "Nenašli sa žiadni pacienti zodpovedajúci zadaným kritériám."}
              </td>
            </tr>
          ) : (
            patients.map((patient, index) => (
              <tr
                key={patient.id}
                className="hover:bg-background transition-colors"
              >
                <td className="py-3 px-4 text-center font-mono tabular-nums text-muted">
                  {(currentPage - 1) * pageSize + index + 1}.
                </td>
                <td className="py-3 px-4 font-semibold text-foreground">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(patient)}
                    className="hover:text-primary hover:underline text-left cursor-pointer"
                  >
                    {patient.family_name} {patient.given_name}
                  </button>
                </td>
                <td className="py-3 px-4 font-mono tabular-nums text-muted">
                  {formatDate(patient.birth_date)}
                </td>
                <td className="py-3 px-4 font-mono tabular-nums text-muted">
                  {maskRc(patient.birth_number)}
                </td>
                <td className="py-3 px-4 text-muted">
                  {getSexLabel(patient.sex)}
                </td>
                <td className="py-3 px-4 text-foreground">
                  {getInsurerName(patient.insurer_code)}
                </td>
                <td className="py-3 px-4 font-mono text-muted">
                  {patient.phone || "-"}
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(patient)}
                      className="px-2.5 py-1 text-slate-600 hover:text-primary hover:bg-primary-light/50 border border-border rounded text-xs transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Detail</span>
                    </button>

                    {!isDoctor && (
                      <button
                        type="button"
                        onClick={() => onEdit(patient)}
                        className="px-2.5 py-1 text-slate-600 hover:text-primary hover:bg-primary-light/50 border border-border rounded text-xs transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Upraviť</span>
                      </button>
                    )}

                    {canOpenPatientCard && (
                      <button
                        type="button"
                        onClick={() => onOpenPatientCard(patient.id)}
                        className="px-2.5 py-1 bg-primary text-white rounded text-xs transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <span>Karta</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>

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
