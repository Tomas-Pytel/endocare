"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { waitingRoomEntrySchema, type WaitingRoomEntryFormValues } from "@/schemas/encounter.schema";
import { createEncounter } from "@/services/encounter.service";
import type { Patient } from "@/types/patient";
import type { Doctor } from "@/types/user";
import type { Appointment } from "@/types/appointment";
import { maskRc, formatDate } from "@/utils/formatters";

interface AddPatientModalProps {
  patient: Patient;
  doctors: Doctor[];
  appointment: Appointment | null;
  onClose: () => void;
  onAdded: () => Promise<void>;
}

export const AddPatientModal = ({
  patient,
  doctors,
  appointment,
  onClose,
  onAdded,
}: AddPatientModalProps) => {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<WaitingRoomEntryFormValues>({
    resolver: zodResolver(waitingRoomEntrySchema),
    defaultValues: {
      doctor_id: appointment?.doctor_id ?? doctors[0]?.id ?? 0,
      reason: appointment?.reason ?? "",
    },
  });

  const onSubmit = async ({
    doctor_id,
    reason,
  }: WaitingRoomEntryFormValues) => {
    setSubmitError(null);
    try {
      await createEncounter({
        patient_id: patient.id,
        doctor_id,
        appointment_id: appointment?.id ?? null,
        reason,
      });
      await onAdded();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Pacienta sa nepodarilo zaradiť do čakárne.",
      );
    }
  };

  const appointmentDoctor = appointment
    ? doctors.find((doctor) => doctor.id === appointment.doctor_id)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-lg border border-border shadow-xl max-w-md w-full p-5 overflow-hidden animate-in fade-in">
        <h3 className="text-base font-bold text-foreground mb-2 flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-primary" />
          Zaradiť pacienta do čakárne
        </h3>

        <div className="p-3 bg-background rounded-md border border-border mb-4 text-xs">
          <div className="font-semibold text-foreground">
            {patient.family_name} {patient.given_name}
          </div>
          <div className="text-muted flex items-center gap-2 mt-0.5 font-mono">
            <span>Nar.: {formatDate(patient.birth_date)}</span>
            <span>·</span>
            <span>RČ: {maskRc(patient.birth_number)}</span>
          </div>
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
          <div className="space-y-3 mb-4">
            {appointment ? (
              <div className="p-3 bg-background rounded-md border border-border text-xs text-foreground">
                Pacient má na dnes objednávku{" "}
                {appointmentDoctor
                  ? `u MUDr. ${appointmentDoctor.family_name}`
                  : "u objednaného lekára"}
                . Návšteva sa priradí k objednávke.
              </div>
            ) : (
              <div>
                <label
                  htmlFor="waiting-room-doctor"
                  className="block text-xs font-medium text-foreground mb-1"
                >
                  Ošetrujúci lekár <span className="text-rose-500">*</span>
                </label>
                <select
                  id="waiting-room-doctor"
                  {...register("doctor_id", { valueAsNumber: true })}
                  aria-invalid={!!errors.doctor_id}
                  className="w-full text-xs rounded-md border border-border p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F766E]/40"
                >
                  {doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      MUDr. {doctor.family_name} (
                      {doctor.specialty || "Lekár"})
                    </option>
                  ))}
                </select>
                {errors.doctor_id && (
                  <p className="text-[11px] text-danger mt-1">
                    {errors.doctor_id.message}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="waiting-room-reason"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Príčina návštevy <span className="text-rose-500">*</span>
              </label>
              <input
                id="waiting-room-reason"
                type="text"
                maxLength={255}
                {...register("reason")}
                aria-invalid={!!errors.reason}
                placeholder="napr. Pravidelná kontrola, odber krvi, konzultácia..."
                className="w-full text-xs rounded-md border border-border p-2 focus:outline-hidden focus:ring-2 focus:ring-[#0F766E]/40"
              />
              {errors.reason && (
                <p className="text-[11px] text-danger mt-1">
                  {errors.reason.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Zrušiť
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Zaraďujem…" : "Potvrdiť zaradenie"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
