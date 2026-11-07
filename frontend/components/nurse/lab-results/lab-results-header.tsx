import { ClipboardCheck } from "lucide-react";
import type { Patient } from "@/types/patient";
import type { LabOrder } from "@/types/lab-order";

interface LabResultsHeaderProps {
  pendingOrders: LabOrder[];
  patients: Patient[];
  activeOrderId?: number;
  onOrderChange: (orderId: number) => void;
}

export const LabResultsHeader = ({
  pendingOrders,
  patients,
  activeOrderId,
  onOrderChange,
}: LabResultsHeaderProps) => (
  <div className="bg-white rounded-lg border border-border p-4 shadow-xs">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-primary" />
          <h2 className="text-base font-bold text-foreground">
            Zadávanie laboratórnych výsledkov
          </h2>
        </div>
        <p className="text-xs text-muted mt-0.5">
          Automatické párovanie so žiadankou · Výpočet interpretácie N / L / H
          podľa referenčnej normy
        </p>
      </div>

      {pendingOrders.length > 0 && (
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted font-medium">Žiadanka:</span>
          <select
            value={activeOrderId}
            onChange={(event) => onOrderChange(Number(event.target.value))}
            className="text-xs rounded-md border border-border p-2 bg-white font-medium text-foreground focus:ring-2 focus:ring-[#0F766E]/40"
          >
            {pendingOrders.map((order) => {
              const patient = patients.find(
                (item) => item.id === order.patient_id,
              );
              return (
                <option key={order.id} value={order.id}>
                  {patient?.family_name} {patient?.given_name} (Kód:{" "}
                  {order.specimen_barcode || "-"})
                </option>
              );
            })}
          </select>
        </div>
      )}
    </div>
  </div>
);
