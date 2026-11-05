import type {
  ObservationCode,
  ObservationInterpretation,
  ReferenceRange,
} from "@/types/common";
import type { UseFormRegisterReturn } from "react-hook-form";
import {
  formatReferenceRange,
  getInterpretationBadge,
} from "@/utils/formatters";

interface LabResultValueFieldProps {
  code: ObservationCode | undefined;
  referenceRange: ReferenceRange | undefined;
  registration: UseFormRegisterReturn;
  error?: string;
  interpretation: ObservationInterpretation | null;
}

export const LabResultValueField = ({
  code,
  referenceRange,
  registration,
  error,
  interpretation,
}: LabResultValueFieldProps) => {
  const badge = getInterpretationBadge(interpretation);
  const referenceRangeText = formatReferenceRange(referenceRange);

  return (
    <div className="p-4 rounded-lg border border-border bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <div className="font-bold text-xs text-foreground">
          {code?.display_sk}
        </div>
        <div className="text-[11px] text-muted font-mono mt-0.5">
          Norma:{" "}
          {referenceRangeText
            ? `${referenceRangeText} ${code?.unit || ""}`
            : "Nie je definovaná"}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative w-36">
          <input
            type="number"
            step={
              code?.decimals === null || code === undefined
                ? "any"
                : 10 ** -code.decimals
            }
            required
            {...registration}
            aria-invalid={!!error}
            placeholder="0.00"
            className="w-full text-xs rounded-md border border-border p-2 pr-12 font-mono tabular-nums font-semibold focus:ring-2 focus:ring-[#0F766E]/40"
          />
          <span className="absolute right-2.5 top-2 text-[11px] text-muted font-mono">
            {code?.unit}
          </span>
          {error && (
            <p className="text-[11px] text-danger mt-1">{error}</p>
          )}
        </div>

        <div className="w-28 text-right">
          {interpretation ? (
            <span
              className={`inline-block text-[11px] px-2 py-0.5 rounded ${badge.className}`}
            >
              {badge.label}
            </span>
          ) : (
            <span className="text-slate-400 text-xs">-</span>
          )}
        </div>
      </div>
    </div>
  );
};
