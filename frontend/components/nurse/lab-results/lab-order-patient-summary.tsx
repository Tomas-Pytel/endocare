import type { Patient } from "@/types/patient";
import type { LabOrder } from "@/types/lab-order";
import { formatDate, formatTime, maskRc } from "../../../utils/formatters";

interface LabOrderPatientSummaryProps {
  order: LabOrder;
  patient?: Patient;
}

export const LabOrderPatientSummary = ({
  order,
  patient,
}: LabOrderPatientSummaryProps) => (
  <div className="p-4 bg-background rounded-lg border border-border flex flex-wrap items-center justify-between gap-3 text-xs">
    <div>
      <div className="font-bold text-sm text-foreground">
        Pacient: {patient?.family_name} {patient?.given_name}
      </div>
      <div className="text-muted font-mono mt-0.5">
        RČ: {maskRc(patient?.birth_number)} · Nar.:{" "}
        {formatDate(patient?.birth_date)}
      </div>
    </div>

    <div className="text-right">
      <div className="font-mono font-semibold text-primary">
        Čiarový kód: {order.specimen_barcode || "-"}
      </div>
      <div className="text-muted text-[11px]">
        Odber: {formatDate(order.collected_at)} {formatTime(order.collected_at)}
      </div>
    </div>
  </div>
);
