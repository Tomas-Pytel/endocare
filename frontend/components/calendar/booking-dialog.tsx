"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { formatDate, formatTime, maskRc } from "@/utils/formatters";
import type { Patient } from "@/types/patient";
import type { Slot } from "@/types/appointment";
import {
  appointmentSchema,
  type AppointmentFormValues,
} from "@/schemas/appointment.schema";
import { createAppointment } from "@/services/appointment.service";
import { getPatients } from "@/services/patient.service";

interface PatientSearchState {
  key: string;
  items: Patient[];
  total_count: number;
  error: string | null;
}

interface BookingDialogProps {
  slot: Slot;
  selectedDate: string;
  onClose: () => void;
  onBooked: () => void;
}

export function BookingDialog({
  slot,
  selectedDate,
  onClose,
  onBooked,
}: BookingDialogProps) {
  const [patientSearch, setPatientSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchState, setSearchState] = useState<PatientSearchState | null>(
    null,
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: { patient_id: 0, reason: "", note: "" },
  });
  const selectedPatientId = useWatch({ control, name: "patient_id" });

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(patientSearch.trim());
    }, 300);
    return () => clearTimeout(handler);
  }, [patientSearch]);

  useEffect(() => {
    if (debouncedSearch.length < 2) return;

    let isActive = true;

    void getPatients({ search: debouncedSearch, active: true, pageSize: 10 })
      .then((response) => {
        if (!isActive) return;
        setSearchState({
          key: debouncedSearch,
          items: response.items,
          total_count: response.total_count,
          error: null,
        });
      })
      .catch(() => {
        if (!isActive) return;
        setSearchState({
          key: debouncedSearch,
          items: [],
          total_count: 0,
          error: "Pacientov sa nepodarilo vyhľadať.",
        });
      });

    return () => {
      isActive = false;
    };
  }, [debouncedSearch]);

  const currentSearch =
    searchState?.key === debouncedSearch ? searchState : null;

  const onSubmit = async ({
    patient_id,
    reason,
    note,
  }: AppointmentFormValues) => {
    setSubmitError(null);
    try {
      await createAppointment({
        slot_id: slot.id,
        patient_id,
        reason,
        note: note === "" ? null : note,
      });
      onBooked();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Termín sa nepodarilo rezervovať.",
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-lg border border-border shadow-xl max-w-md w-full p-5 overflow-hidden animate-in fade-in">
        <div className="flex items-start justify-between pb-3 border-b border-border mb-3">
          <div>
            <h3 className="text-base font-bold text-foreground">
              Objednať pacienta na termín
            </h3>
            <div className="text-xs text-primary font-mono mt-0.5">
              Čas: {formatTime(slot.start_at)} – {formatTime(slot.end_at)} (
              {formatDate(selectedDate)})
            </div>
          </div>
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
              htmlFor="patient-search"
              className="block text-xs font-medium text-foreground mb-1"
            >
              Vyhľadať pacienta <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                id="patient-search"
                type="text"
                value={patientSearch}
                onChange={(event) => {
                  setSearchState(null);
                  setDebouncedSearch("");
                  setPatientSearch(event.target.value);
                  if (selectedPatientId !== 0) {
                    setValue("patient_id", 0);
                  }
                }}
                placeholder="Meno, priezvisko, rodné číslo alebo telefón..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-border focus:ring-2 focus:ring-primary/40"
              />
            </div>

            {patientSearch.trim().length >= 2 && (
              <div className="mt-1 border border-border rounded-md max-h-36 overflow-y-auto divide-y divide-border bg-white">
                {currentSearch === null ? (
                  <p className="p-2 text-xs text-muted">Hľadám…</p>
                ) : currentSearch.error ? (
                  <p className="p-2 text-xs text-muted">
                    {currentSearch.error}
                  </p>
                ) : currentSearch.items.length === 0 ? (
                  <p className="p-2 text-xs text-muted">
                    Žiadny aktívny pacient nevyhovuje hľadaniu.
                  </p>
                ) : (
                  <>
                    {currentSearch.items.map((patient) => (
                      <button
                        key={patient.id}
                        type="button"
                        onClick={() => {
                          setValue("patient_id", patient.id, {
                            shouldValidate: true,
                          });
                          setPatientSearch(
                            `${patient.family_name} ${patient.given_name}`,
                          );
                        }}
                        className={`w-full text-left p-2 text-xs cursor-pointer flex items-center justify-between hover:bg-primary-light/40 ${
                          selectedPatientId === patient.id
                            ? "bg-primary-light text-primary font-semibold"
                            : ""
                        }`}
                      >
                        <span>
                          {patient.family_name} {patient.given_name}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {maskRc(patient.birth_number)}
                        </span>
                      </button>
                    ))}
                    {currentSearch.total_count > currentSearch.items.length && (
                      <p className="p-2 text-xs text-muted">
                        Zobrazených {currentSearch.items.length} z{" "}
                        {currentSearch.total_count} – spresnite hľadanie.
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
            {errors.patient_id && (
              <p className="text-[11px] text-danger mt-1">
                {errors.patient_id.message}
              </p>
            )}
          </div>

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
              onClick={onClose}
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
              {isSubmitting ? "Rezervujem…" : "Rezervovať termín"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
