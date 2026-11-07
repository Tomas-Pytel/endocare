import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { LabOrderPatientSummary } from "@/components/nurse/lab-results/lab-order-patient-summary";
import { LabResultValueField } from "@/components/nurse/lab-results/lab-result-value-field";
import {
  labResultsSchema,
  type LabResultsFormInput,
  type LabResultsFormValues,
} from "@/schemas/lab.schema";
import { submitLabResults } from "@/services/lab-result.service";
import type { Patient } from "@/types/patient";
import type { ObservationCode, ObservationInterpretation, ReferenceRange } from "@/types/observation";
import type { LabOrder } from "@/types/lab-order";

interface LabResultsFormProps {
  order: LabOrder;
  patient?: Patient;
  observationCodes: ObservationCode[];
  referenceRanges: ReferenceRange[];
  onSaved: () => Promise<void>;
}

export const LabResultsForm = ({
  order,
  patient,
  observationCodes,
  referenceRanges,
  onSaved,
}: LabResultsFormProps) => {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LabResultsFormInput, unknown, LabResultsFormValues>({
    resolver: zodResolver(labResultsSchema),
    defaultValues: {
      results: order.code_ids.map((code_id) => ({ code_id, value: "" })),
    },
  });
  const watchedResults = useWatch({ control, name: "results" });

  const calculateInterpretation = (
    codeId: number,
    value: string,
  ): ObservationInterpretation | null => {
    const numericValue = parseFloat(value);
    if (isNaN(numericValue)) return null;

    const referenceRange = referenceRanges.find(
      (range) => range.code_id === codeId,
    );
    if (
      !referenceRange ||
      (referenceRange.low === null && referenceRange.high === null)
    ) {
      return null;
    }

    if (referenceRange.high !== null && numericValue > referenceRange.high) {
      return "H";
    }
    if (referenceRange.low !== null && numericValue < referenceRange.low) {
      return "L";
    }
    return "N";
  };

  const onSubmit = async (values: LabResultsFormValues) => {
    setSubmitError(null);
    try {
      await submitLabResults(
        order.id,
        values.results.map((result) => ({
          code_id: result.code_id,
          value_num: result.value,
        })),
      );
      await onSaved();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Laboratórne výsledky sa nepodarilo uložiť.",
      );
    }
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="bg-white rounded-lg border border-border p-6 shadow-xs space-y-6"
    >
      <LabOrderPatientSummary order={order} patient={patient} />

      {submitError && (
        <div
          role="alert"
          className="p-3 bg-rose-50 border border-rose-200 text-danger text-xs rounded-md"
        >
          {submitError}
        </div>
      )}

      <div className="space-y-4">
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
          Namerané laboratórne hodnoty
        </h3>

        <div className="space-y-3">
          {order.code_ids.map((codeId, index) => {
            const value = watchedResults?.[index]?.value;
            const fieldError = errors.results?.[index]?.value?.message;

            return (
              <LabResultValueField
                key={codeId}
                code={observationCodes.find((item) => item.id === codeId)}
                referenceRange={referenceRanges.find(
                  (item) => item.code_id === codeId,
                )}
                registration={register(`results.${index}.value`)}
                error={fieldError}
                interpretation={calculateInterpretation(codeId, value ?? "")}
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
          disabled={isSubmitting}
          className="px-5 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-md text-xs font-semibold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
        >
          <Check className="w-4 h-4" />
          <span>Uložiť a validovať výsledky</span>
        </button>
      </div>
    </form>
  );
};
