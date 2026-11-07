import React from "react";
import { Barcode } from "lucide-react";
import { formatDate, formatTime, maskRc } from "../../../utils/formatters";
import type { Patient } from "@/types/patient";
import type { ObservationCode } from "@/types/observation";
import type { LabOrder } from "@/types/lab-order";

interface LabOrdersTableProps {
  orders: LabOrder[];
  patients: Patient[];
  labCodes: ObservationCode[];
  onCollect: (order: LabOrder) => void;
  onEnterResults: () => void;
}

export const LabOrdersTable = ({
  orders,
  patients,
  labCodes,
  onCollect,
  onEnterResults,
}: LabOrdersTableProps) => (
  <div className="bg-white rounded-lg border border-border overflow-hidden shadow-xs">
    <div className="overflow-x-auto">
      <table className="w-full text-xs text-left border-collapse">
        <thead>
          <tr className="bg-background text-muted border-b border-border">
            <th className="py-3 px-4 font-semibold">Dátum / Čas žiadanky</th>
            <th className="py-3 px-4 font-semibold">Pacient</th>
            <th className="py-3 px-4 font-semibold">Objednané analyty</th>
            <th className="py-3 px-4 font-semibold">Priorita</th>
            <th className="py-3 px-4 font-semibold">Nalačno</th>
            <th className="py-3 px-4 font-semibold">Čiarový kód</th>
            <th className="py-3 px-4 font-semibold">Stav žiadanky</th>
            <th className="py-3 px-4 font-semibold text-right">Akcie</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {orders.map((order) => {
            const patient = patients.find(
              (item) => item.id === order.patient_id,
            );
            const orderCodes = labCodes.filter((code) =>
              order.code_ids.includes(code.id),
            );
            const isPendingCollection =
              order.status === "active" && !order.collected_at;
            const isCollectedAwaitingResult =
              order.status === "active" && order.collected_at;
            const isCompleted = order.status === "completed";

            return (
              <tr
                key={order.id}
                className="hover:bg-background transition-colors"
              >
                <td className="py-3 px-4 font-mono tabular-nums text-foreground">
                  {formatDate(order.requested_at)}{" "}
                  <span className="text-muted">
                    {formatTime(order.requested_at)}
                  </span>
                </td>
                <td className="py-3 px-4 font-semibold text-foreground">
                  {patient
                    ? `${patient.family_name} ${patient.given_name}`
                    : "-"}
                  <div className="text-[11px] font-normal text-slate-400 font-mono">
                    {maskRc(patient?.birth_number)}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-1">
                    {orderCodes.map((code) => (
                      <span
                        key={code.id}
                        className="bg-[#F1F5F9] text-slate-700 px-1.5 py-0.5 rounded text-[11px] font-medium"
                      >
                        {code.display_sk.split(" ")[0]}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-3 px-4">
                  {order.priority === "urgent" ? (
                    <span className="text-rose-700 bg-rose-50 font-bold px-2 py-0.5 rounded text-[11px] border border-rose-200">
                      Statim (Urgent)
                    </span>
                  ) : (
                    <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                      Rutinná
                    </span>
                  )}
                </td>
                <td className="py-3 px-4">
                  {order.fasting ? (
                    <span className="text-emerald-700 font-medium">Áno</span>
                  ) : (
                    <span className="text-slate-400">Nie</span>
                  )}
                </td>
                <td className="py-3 px-4 font-mono font-medium text-slate-600 tabular-nums">
                  {order.specimen_barcode ? (
                    <span className="flex items-center gap-1">
                      <Barcode className="w-3.5 h-3.5 text-slate-400" />
                      <span>{order.specimen_barcode}</span>
                    </span>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="py-3 px-4">
                  {isPendingCollection && (
                    <span className="text-amber-700 bg-amber-50 font-medium px-2 py-0.5 rounded text-[11px] border border-amber-200">
                      Čaká na odber
                    </span>
                  )}
                  {isCollectedAwaitingResult && (
                    <span className="text-blue-700 bg-blue-50 font-medium px-2 py-0.5 rounded text-[11px] border border-blue-200">
                      Odobraté - čaká na výsledok
                    </span>
                  )}
                  {isCompleted && (
                    <span className="text-emerald-700 bg-emerald-50 font-medium px-2 py-0.5 rounded text-[11px] border border-emerald-200">
                      Dokončené
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 text-right">
                  {isPendingCollection && (
                    <button
                      type="button"
                      onClick={() => onCollect(order)}
                      className="px-2.5 py-1 bg-primary hover:bg-primary/90 text-white rounded text-xs font-medium shadow-xs transition-colors cursor-pointer"
                    >
                      Potvrdiť odber
                    </button>
                  )}
                  {isCollectedAwaitingResult && (
                    <button
                      type="button"
                      onClick={onEnterResults}
                      className="px-2.5 py-1 text-secondary hover:bg-blue-50 border border-blue-200 rounded text-xs font-medium transition-colors cursor-pointer"
                    >
                      Zadať výsledky
                    </button>
                  )}
                  {isCompleted && (
                    <span className="text-slate-400 text-xs italic">
                      Spracované
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);
