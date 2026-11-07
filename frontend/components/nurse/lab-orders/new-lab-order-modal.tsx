import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, X } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { labOrderSchema, type LabOrderFormInput, type LabOrderFormValues } from "@/schemas/lab.schema";
import { createLabOrder } from "@/services/lab-order.service";
import type { Patient } from "@/types/patient";
import type { Encounter } from "@/types/encounter";
import type { ObservationCode } from "@/types/observation";
import type { LabOrder } from "@/types/lab-order";
import { maskRc } from "@/utils/formatters";

interface NewLabOrderModalProps {
  patients: Patient[];
  encounters: Encounter[];
  labCodes: ObservationCode[];
  onClose: () => void;
  onCreated: (order: LabOrder) => void;
}

export const NewLabOrderModal = ({
  patients,
  encounters,
  labCodes,
  onClose,
  onCreated,
}: NewLabOrderModalProps) => {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LabOrderFormInput, unknown, LabOrderFormValues>({
    resolver: zodResolver(labOrderSchema),
    defaultValues: {
      encounter_id: encounters[0]?.id ?? 0,
      code_ids: [],
      priority: "routine",
      fasting: true,
    },
  });

  const onSubmit = async (values: LabOrderFormValues) => {
    setSubmitError(null);
    try {
      const order = await createLabOrder(values);
      onCreated(order);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Laboratórnu žiadanku sa nepodarilo vytvoriť.",
      );
    }
  };
  const selectedCodeIds = useWatch({ control, name: "code_ids" });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-lg border border-border shadow-xl max-w-lg w-full p-6 animate-in fade-in">
        <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
          <h3 className="text-base font-bold text-foreground">
            Nová laboratórna žiadanka
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mb-3 p-2 bg-rose-50 border border-rose-200 text-danger text-xs rounded"
          >
            {submitError}
          </div>
        )}

        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4 text-xs"
        >
          <div>
            <label
              htmlFor="lab-order-encounter"
              className="block font-medium text-foreground mb-1"
            >
              Výber pacienta (len prítomní v čakárni){" "}
              <span className="text-rose-500">*</span>
            </label>
            {encounters.length === 0 ? (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-md text-xs space-y-1">
                <div className="font-semibold flex items-center gap-1.5 text-amber-800">
                  <AlertCircle className="w-4 h-4" />
                  <span>Žiadny pacient momentálne nie je v čakárni</span>
                </div>
                <p className="text-[11px] text-amber-700">
                  Laboratórnu žiadanku na odber krvi je možné vystaviť výlučne
                  pacientovi, ktorý je prítomný v ambulancii. Najskôr zaraďte
                  pacienta do čakárne.
                </p>
              </div>
            ) : (
              <>
                <select
                  id="lab-order-encounter"
                  {...register("encounter_id", { valueAsNumber: true })}
                  aria-invalid={!!errors.encounter_id}
                  className="w-full text-xs rounded-md border border-border p-2 bg-white focus:ring-2 focus:ring-[#0F766E]/40"
                >
                  {encounters.map((encounter) => {
                    const patient = patients.find(
                      (item) => item.id === encounter.patient_id,
                    );
                    return (
                      <option key={encounter.id} value={encounter.id}>
                        {patient?.family_name} {patient?.given_name} (
                        {maskRc(patient?.birth_number)}) - Stav:{" "}
                        {encounter.status === "in_progress"
                          ? "Vo vyšetrení"
                          : "Prítomný"}
                      </option>
                    );
                  })}
                </select>
                {errors.encounter_id && (
                  <p className="text-[11px] text-danger mt-1">
                    {errors.encounter_id.message}
                  </p>
                )}
              </>
            )}
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1.5">
              Požadované analyty (odberové vyšetrenia){" "}
              <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2 bg-background p-3 rounded-md border border-border">
              {labCodes.map((code) => {
                const checkbox = register("code_ids");
                const checked = selectedCodeIds.some(
                  (codeId) => Number(codeId) === code.id,
                );
                return (
                  <label
                    key={code.id}
                    className={`flex items-center gap-2 p-2 rounded border cursor-pointer select-none transition-colors ${
                      checked
                        ? "bg-primary-light/50 border-primary text-primary font-semibold"
                        : "bg-white border-border text-foreground"
                    }`}
                  >
                    <input
                      type="checkbox"
                      {...checkbox}
                      value={code.id}
                      aria-invalid={!!errors.code_ids}
                      className="rounded text-primary focus:ring-[#0F766E]"
                    />
                    <span>{code.display_sk}</span>
                  </label>
                );
              })}
            </div>
            {errors.code_ids && (
              <p className="text-[11px] text-danger mt-1">
                {errors.code_ids.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="lab-order-priority"
                className="block font-medium text-foreground mb-1"
              >
                Priorita
              </label>
              <select
                id="lab-order-priority"
                {...register("priority")}
                className="w-full text-xs rounded-md border border-border p-2 bg-white focus:ring-2 focus:ring-[#0F766E]/40"
              >
                <option value="routine">Rutinná (do 4 hodín)</option>
                <option value="urgent">Statim (Urgentné do 60 min)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-foreground mb-1">
                Režim odberu
              </label>
              <label className="flex items-center gap-2 mt-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  {...register("fasting")}
                  className="rounded text-primary focus:ring-[#0F766E]"
                />
                <span className="text-foreground">Odber nalačno</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Zrušiť
            </button>
            <button
              type="submit"
              disabled={encounters.length === 0 || isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed rounded-md shadow-xs transition-colors cursor-pointer"
            >
              Vytvoriť žiadanku
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
