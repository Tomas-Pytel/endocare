"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  amendmentSchema,
  type AmendmentFormInput,
  type AmendmentFormValues,
} from "@/schemas/clinical-document.schema";
import { addClinicalDocumentAmendment } from "@/services/clinical-document.service";

interface AmendmentModalProps {
  documentId: number;
  onClose: () => void;
  onSaved: () => void;
}

export const AmendmentModal = ({
  documentId,
  onClose,
  onSaved,
}: AmendmentModalProps) => {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AmendmentFormInput, unknown, AmendmentFormValues>({
    resolver: zodResolver(amendmentSchema),
    defaultValues: { note: "" },
  });

  const onSubmit = async ({ note }: AmendmentFormValues) => {
    setSubmitError(null);
    try {
      await addClinicalDocumentAmendment(documentId, note);
      onSaved();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Dodatok sa nepodarilo uložiť.",
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-lg border border-border shadow-xl max-w-md w-full p-5 animate-in fade-in">
        <div className="flex items-start justify-between pb-3 border-b border-border mb-3">
          <h3 className="text-base font-bold text-foreground">
            Pridať dodatok k nálezu
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer disabled:opacity-50"
            aria-label="Zavrieť"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-muted mb-3">
          Pôvodný lekársky záznam zostáva nezmenený. Váš dodatok bude pripojený
          ako nový auditovaný dokument.
        </p>

        {submitError && (
          <div
            role="alert"
            className="mb-3 p-2 bg-rose-50 border border-rose-200 text-danger text-xs rounded"
          >
            {submitError}
          </div>
        )}

        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <textarea
            rows={4}
            {...register("note")}
            aria-invalid={!!errors.note}
            placeholder="Zadajte text dodatku (napr. dodatočné laboratórne odporúčanie, telefonická konzultácia)..."
            className="w-full text-xs rounded-md border border-border p-2.5 focus:ring-2 focus:ring-[#0F766E]/40"
            autoFocus
          />
          {errors.note && (
            <p className="text-[11px] text-danger mt-1">
              {errors.note.message}
            </p>
          )}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border mt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              Zrušiť
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Ukladám…" : "Uložiť dodatok"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
