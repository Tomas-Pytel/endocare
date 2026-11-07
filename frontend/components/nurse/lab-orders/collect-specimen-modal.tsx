"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Barcode, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  specimenCollectionSchema,
  type SpecimenCollectionFormInput,
  type SpecimenCollectionFormValues,
} from "@/schemas/lab.schema";
import { collectSpecimen } from "@/services/lab-order.service";
import type { LabOrder } from "@/types/lab-order";

interface CollectSpecimenModalProps {
  order: LabOrder;
  onClose: () => void;
  onCollected: (order: LabOrder) => void;
}

export const CollectSpecimenModal = ({
  order,
  onClose,
  onCollected,
}: CollectSpecimenModalProps) => {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<
    SpecimenCollectionFormInput,
    unknown,
    SpecimenCollectionFormValues
  >({
    resolver: zodResolver(specimenCollectionSchema),
    defaultValues: { specimen_barcode: "" },
  });

  const onSubmit = async ({
    specimen_barcode,
  }: SpecimenCollectionFormValues) => {
    setSubmitError(null);
    try {
      const collectedOrder = await collectSpecimen(
        order.id,
        specimen_barcode,
      );
      onCollected(collectedOrder);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Odber biologického materiálu sa nepodarilo potvrdiť.",
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-lg border border-border shadow-xl max-w-md w-full p-5 animate-in fade-in">
        <div className="flex items-start justify-between pb-3 border-b border-border mb-3">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Barcode className="w-5 h-5 text-primary" />
            Potvrdiť odber biologického materiálu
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

        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-3 text-xs mb-4">
            <p className="text-muted">
              Naskenujte alebo zadajte čiarový kód z odberovej skúmavky (EDTA /
              sérum).
            </p>
            <div>
              <label
                htmlFor="specimen-barcode"
                className="block font-medium text-foreground mb-1"
              >
                Čiarový kód skúmavky <span className="text-rose-500">*</span>
              </label>
              <input
                id="specimen-barcode"
                type="text"
                {...register("specimen_barcode")}
                aria-invalid={!!errors.specimen_barcode}
                placeholder="SK-2026-XXXXXX"
                className="w-full text-xs rounded-md border border-border p-2.5 font-mono focus:ring-2 focus:ring-[#0F766E]/40"
                autoFocus
              />
              {errors.specimen_barcode && (
                <p className="text-[11px] text-danger mt-1">
                  {errors.specimen_barcode.message}
                </p>
              )}
            </div>
            <div className="p-3 bg-background rounded-md border border-border text-muted text-[11px] leading-relaxed">
              Po potvrdení odberu sa automaticky zaznamená čas odberu a
              podpisujúca sestra. Žiadanka prejde do stavu „Čaká na výsledok“.
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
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
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs transition-colors cursor-pointer"
            >
              Potvrdiť a odoslať do labu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
