import React from "react";
import { Shield } from "lucide-react";
import { formatDateTime } from "../../../utils/formatters";
import type { AuditLogItem } from "@/types/audit-log";

interface AuditLogDetailModalProps {
  item: AuditLogItem;
  onClose: () => void;
}

export const AuditLogDetailModal = ({
  item,
  onClose,
}: AuditLogDetailModalProps) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
    <div className="bg-white rounded-lg border border-border shadow-xl max-w-lg w-full p-5 animate-in fade-in text-xs">
      <div className="flex items-center justify-between pb-3 border-b border-border mb-3">
        <h3 className="text-base font-bold text-foreground flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary" />
          Detail auditného záznamu #{item.id}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 cursor-pointer"
          aria-label="Zavrieť detail"
        >
          ✕
        </button>
      </div>

      <div className="space-y-2 mb-4">
        <div className="grid grid-cols-2 gap-2 bg-background p-3 rounded border border-border font-mono">
          <div>
            <span className="text-slate-400 block text-[10px]">Čas:</span>
            <span className="text-slate-800">
              {formatDateTime(item.occurred_at)}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Aktér:</span>
            <span className="text-slate-800">{item.actor_name ?? "-"}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Akcia:</span>
            <span className="text-slate-800 font-bold">{item.action}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">
              Prostriedok:
            </span>
            <span className="text-slate-800">{item.resource_type ?? "-"}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Výsledok:</span>
            <span className="text-slate-800">{item.outcome}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Pacient:</span>
            <span className="text-slate-800">{item.patient_name ?? "-"}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">
              ID záznamu:
            </span>
            <span className="text-slate-800">{item.resource_id ?? "-"}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">IP adresa:</span>
            <span className="text-slate-800">{item.ip_address ?? "-"}</span>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-foreground mb-1">
            Metadáta udalosti (detail):
          </label>
          <pre className="p-3 bg-slate-900 text-slate-100 rounded-md font-mono text-[11px] overflow-x-auto">
            {item.detail === null
              ? "-"
              : JSON.stringify(item.detail, null, 2)}
          </pre>
        </div>
      </div>

      <div className="flex justify-end pt-3 border-t border-border">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded cursor-pointer"
        >
          Zavrieť
        </button>
      </div>
    </div>
  </div>
);
