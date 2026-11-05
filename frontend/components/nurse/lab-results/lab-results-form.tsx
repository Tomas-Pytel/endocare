import React from "react";
import { Check } from "lucide-react";
import type {
  LabOrder,
  ObservationCode,
  ObservationInterpretation,
  Patient,
  ReferenceRange,
} from "@/types/common";
import { LabOrderPatientSummary } from "@/components/nurse/lab-results/lab-order-patient-summary";
import { LabResultValueField } from "@/components/nurse/lab-results/lab-result-value-field";

interface LabResultsFormProps {
  order: LabOrder;
  patient?: Patient;
  observationCodes: ObservationCode[];
  referenceRanges: ReferenceRange[];
  values: Record<number, string>;
  error: string | null;
  onValueChange: (codeId: number, value: string) => void;
  calculateInterpretation: (
    codeId: number,
    value: string,
  ) => ObservationInterpretation | null;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

export const LabResultsForm = ({
  order,
  patient,
  observationCodes,
  referenceRanges,
  values,
  error,
  onValueChange,
  calculateInterpretation,
  onSubmit,
}: LabResultsFormProps) => (
  <form
    onSubmit={onSubmit}
    className="bg-white rounded-lg border border-border p-6 shadow-xs space-y-6"
  >
    <LabOrderPatientSummary order={order} patient={patient} />

    {error && (
      <div className="p-3 bg-rose-50 border border-rose-200 text-danger text-xs rounded-md">
        {error}
      </div>
    )}

    <div className="space-y-4">
      <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
        Namerané laboratórne hodnoty
      </h3>

      <div className="space-y-3">
        {order.code_ids.map((codeId) => {
          const value = values[codeId] || "";
          return (
            <LabResultValueField
              key={codeId}
              code={observationCodes.find((item) => item.id === codeId)}
              referenceRange={referenceRanges.find(
                (item) => item.code_id === codeId,
              )}
              value={value}
              interpretation={calculateInterpretation(codeId, value)}
              onChange={(nextValue) => onValueChange(codeId, nextValue)}
            />
          );
        })}
      </div>
    </div>

    <div className="flex items-center justify-between pt-4 border-t border-border">
      <span className="text-[11px] text-muted">
        Zadané hodnoty budú trvalo archivované a validované.
      </span>
      <button
        type="submit"
        className="px-5 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
      >
        <Check className="w-4 h-4" />
        <span>Uložiť a validovať výsledky</span>
      </button>
    </div>
  </form>
);
