"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  appointmentDetailsSchema,
  type AppointmentDetailsFormValues,
} from "@/schemas/appointment.schema";
import { updateAppointment } from "@/services/appointment.service";
import type { Appointment } from "@/types/appointment";

interface AppointmentEditFormProps {
  appointment: Appointment;
  onCancel: () => void;
  onSaved: (updated: Appointment) => void;
}

export function AppointmentEditForm({
  appointment,
  onCancel,
  onSaved,
}: AppointmentEditFormProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AppointmentDetailsFormValues>({
    resolver: zodResolver(appointmentDetailsSchema),
    defaultValues: {
      reason: appointment.reason ?? "",
      note: appointment.note ?? "",
    },
  });

  const onSubmit = async ({ reason, note }: AppointmentDetailsFormValues) => {
    setSubmitError(null);
    try {
      const updated = await updateAppointment(appointment.id, {
        reason,
        note: note === "" ? null : note,
      });
      onSaved(updated);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Objednávku sa nepodarilo upraviť.",
      );
    }
  };

  return (
    <>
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
        className="space-y-3.5 text-xs"
      >
        <div>
          <label
            htmlFor="appointment-reason"
            className="block text-xs font-medium text-foreground mb-1"
          >
            Príčina návštevy <span className="text-rose-500">*</span>
          </label>
          <input
            id="appointment-reason"
            type="text"
            maxLength={255}
            {...register("reason")}
            aria-invalid={!!errors.reason}
            placeholder="napr. Kontrola po úprave dávky Euthyrox"
            className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-primary/40"
          />
          {errors.reason && (
            <p className="text-[11px] text-danger mt-1">
              {errors.reason.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="appointment-note"
            className="block text-xs font-medium text-foreground mb-1"
          >
            Interná poznámka
          </label>
          <textarea
            id="appointment-note"
            rows={2}
            maxLength={255}
            {...register("note")}
            aria-invalid={!!errors.note}
            placeholder="napr. Priniesť kartu od obvodného lekára"
            className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-primary/40"
          />
          {errors.note && (
            <p className="text-[11px] text-danger mt-1">
              {errors.note.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border mt-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            Zrušiť
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? "Ukladám…" : "Uložiť zmeny"}
          </button>
        </div>
      </form>
    </>
  );
}
