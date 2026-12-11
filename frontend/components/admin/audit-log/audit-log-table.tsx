import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  XCircle,
} from "lucide-react";
import { formatDateTime, getRoleLabel } from "../../../utils/formatters";
import type { AuditLogItem } from "@/types/audit-log";

const auditDateTimeFormatter = new Intl.DateTimeFormat("sk-SK", {
  timeZone: "Europe/Bratislava",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

interface AuditLogTableProps {
  logs: AuditLogItem[];
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onViewDetails: (item: AuditLogItem) => void;
}

const formatAuditDateTime = (dateString: string) => {
  const date = new Date(dateString);
  return Number.isNaN(date.getTime())
    ? formatDateTime(dateString)
    : auditDateTimeFormatter.format(date);
};

export const AuditLogTable = ({
  logs,
  currentPage,
  totalPages,
  onPageChange,
  onViewDetails,
}: AuditLogTableProps) => (
  <div className="bg-white rounded-lg border border-border overflow-hidden shadow-xs">
    <div className="overflow-x-auto">
      <table className="w-full text-xs text-left border-collapse">
        <thead>
          <tr className="bg-background text-muted border-b border-border">
            <th className="py-3 px-4 font-semibold">Čas udalosti</th>
            <th className="py-3 px-4 font-semibold">Používateľ</th>
            <th className="py-3 px-4 font-semibold">Rola</th>
            <th className="py-3 px-4 font-semibold">Akcia</th>
            <th className="py-3 px-4 font-semibold">Typ záznamu</th>
            <th className="py-3 px-4 font-semibold">Dotknutý pacient</th>
            <th className="py-3 px-4 font-semibold">Výsledok</th>
            <th className="py-3 px-4 font-semibold text-right">Detail</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {logs.length === 0 ? (
            <tr>
              <td colSpan={8} className="py-12 text-center text-muted">
                Zadaným filtrom nezodpovedajú žiadne auditné záznamy.
              </td>
            </tr>
          ) : (
            logs.map((log) => {
              let outcomeBadge =
                "text-emerald-700 bg-emerald-50 border-emerald-200";
              let OutcomeIcon = CheckCircle2;
              if (log.outcome === "DENIED") {
                outcomeBadge = "text-rose-700 bg-rose-50 border-rose-200";
                OutcomeIcon = XCircle;
              } else if (log.outcome === "ERROR") {
                outcomeBadge = "text-amber-700 bg-amber-50 border-amber-200";
                OutcomeIcon = AlertTriangle;
              }

              return (
                <tr
                  key={log.id}
                  className="hover:bg-background transition-colors"
                >
                  <td className="py-3 px-4 font-mono tabular-nums text-foreground">
                    {formatAuditDateTime(log.occurred_at)}
                  </td>
                  <td className="py-3 px-4 font-medium text-foreground">
                    {log.actor_name ?? "-"}
                  </td>
                  <td className="py-3 px-4 font-mono text-muted">
                    {log.actor_role ? getRoleLabel(log.actor_role) : "-"}
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-mono font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-medium text-primary">
                    {log.resource_type ?? "-"}
                  </td>
                  <td className="py-3 px-4 font-semibold text-foreground">
                    {log.patient_name ? (
                      <span>{log.patient_name}</span>
                    ) : (
                      <span className="text-slate-400 font-normal italic">
                        -
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${outcomeBadge}`}
                    >
                      <OutcomeIcon className="w-3 h-3" />
                      <span>{log.outcome}</span>
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onViewDetails(log)}
                      className="p-1.5 text-slate-600 hover:text-primary hover:bg-primary-light/50 border border-border rounded cursor-pointer"
                      title="Zobraziť metadáta auditu"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })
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
          aria-label="Predchádzajúca strana"
          className="p-1.5 border border-border rounded disabled:opacity-40 hover:bg-background cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          aria-label="Nasledujúca strana"
          className="p-1.5 border border-border rounded disabled:opacity-40 hover:bg-background cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
);
