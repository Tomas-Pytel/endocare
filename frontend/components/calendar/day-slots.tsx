import { Ban, Clock, Plus } from "lucide-react";
import {
  formatDate,
  formatTime,
  getAppointmentStatusLabel,
  maskRc,
} from "@/utils/formatters";
import type { Patient } from "@/types/patient";
import type { Doctor } from "@/types/user";
import type { Appointment, Slot } from "@/types/appointment";

interface DaySlotsProps {
  selectedDate: string;
  selectedDoctor?: Doctor;
  selectedDaySlots: Slot[];
  appointments: Appointment[];
  patients: Patient[];
  freeSlotsCount: number;
  busySlotsCount: number;
  isSelectedWeekend: boolean;
  handleOpenSlot: (slot: Slot) => void;
}

export function DaySlots({
  selectedDate,
  selectedDoctor,
  selectedDaySlots,
  appointments,
  patients,
  freeSlotsCount,
  busySlotsCount,
  isSelectedWeekend,
  handleOpenSlot,
}: DaySlotsProps) {
  return (
    <>
      {/* 2. Revealed Day Slots Section (Opens when a day is selected) */}
      <div className="bg-white rounded-lg border border-border p-6 shadow-xs space-y-4 animate-in fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              <h3 className="text-base font-bold text-foreground">
                Voľné vyšetrovacie sloty na {formatDate(selectedDate)}
              </h3>
            </div>
            <p className="text-xs text-muted mt-0.5">
              Lekár: MUDr. {selectedDoctor?.family_name}{" "}
              {selectedDoctor?.given_name} · Kliknite na voľný termín pre
              objednanie pacienta
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-md border border-emerald-200 font-semibold font-mono">
              {freeSlotsCount} voľných termínov
            </span>
            {busySlotsCount > 0 && (
              <span className="text-xs bg-primary-light text-primary px-2.5 py-1 rounded-md border border-primary/20 font-semibold font-mono">
                {busySlotsCount} obsadených
              </span>
            )}
          </div>
        </div>

        {isSelectedWeekend ? (
          <div className="py-12 text-center text-xs text-muted bg-background rounded-lg border border-dashed border-border">
            <Ban className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <div className="font-semibold text-sm text-foreground">
              Víkendový deň bez ordinačných hodín
            </div>
            <p className="mt-1 max-w-sm mx-auto">
              Na soboty a nedele nie sú plánované ambulantné vyšetrenia. Vyberte
              prosím pracovný deň v kalendári vyššie.
            </p>
          </div>
        ) : selectedDaySlots.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted bg-background rounded-lg border border-dashed border-border">
            Pre vybraný deň nie sú naplánované žiadne termíny.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {selectedDaySlots.map((slot) => {
              const appointment = appointments.find(
                (a) => a.slot_id === slot.id && a.status !== "cancelled",
              );
              const patient = appointment
                ? patients.find((p) => p.id === appointment.patient_id)
                : null;

              const startTime = new Date(slot.start_at).getTime();
              const isPastFreeSlot =
                slot.status === "free" &&
                startTime <= new Date().getTime();

              if (slot.status === "blocked" || isPastFreeSlot) {
                return (
                  <div
                    key={slot.id}
                    className="p-3.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-500 text-xs flex items-center justify-between"
                  >
                    <div>
                      <span className="font-mono font-medium block">
                        {formatTime(slot.start_at)} – {formatTime(slot.end_at)}
                      </span>
                      <span className="text-[11px] italic">
                        {isPastFreeSlot
                          ? "Uplynulý termín"
                          : "Blokovaný termín (obed/administratíva)"}
                      </span>
                    </div>
                    <Ban className="w-4 h-4 text-slate-400 shrink-0" />
                  </div>
                );
              }

              if (slot.status === "busy") {
                const statusLabel =
                  appointment && patient && appointment.status !== "booked"
                    ? getAppointmentStatusLabel(appointment.status)
                    : "Obsadené";

                return (
                  <div
                    key={slot.id}
                    onClick={
                      appointment && patient
                        ? () => handleOpenSlot(slot)
                        : undefined
                    }
                    className={`p-3.5 rounded-lg border border-primary/30 bg-primary-light/50 text-xs flex flex-col justify-between ${
                      appointment && patient
                        ? "hover:bg-primary-light/80 transition-colors cursor-pointer"
                        : ""
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono font-bold text-primary text-xs">
                        {formatTime(slot.start_at)} – {formatTime(slot.end_at)}
                      </span>
                      <span className="text-[10px] font-semibold uppercase bg-white text-primary px-1.5 py-0.5 rounded border border-primary/20">
                        {statusLabel}
                      </span>
                    </div>

                    {appointment && patient ? (
                      <div>
                        <div className="font-bold text-sm text-foreground">
                          {patient.family_name} {patient.given_name}
                        </div>
                        <div className="text-[11px] text-muted font-mono">
                          {maskRc(patient.birth_number)}
                        </div>
                        <div className="text-[11px] text-primary font-medium mt-1 truncate">
                          {appointment.reason ?? "Bez zadania"}
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              }

              // Free Slot
              return (
                <div
                  key={slot.id}
                  onClick={() => handleOpenSlot(slot)}
                  className="p-3.5 rounded-lg border border-border bg-white hover:border-primary hover:bg-primary-light/20 transition-all cursor-pointer text-xs flex items-center justify-between group shadow-2xs"
                >
                  <div>
                    <span className="font-mono font-bold text-foreground group-hover:text-primary text-xs block">
                      {formatTime(slot.start_at)} – {formatTime(slot.end_at)}
                    </span>
                    <span className="text-[11px] text-success font-medium">
                      Voľný termín (30 min)
                    </span>
                  </div>

                  <span className="text-xs font-semibold text-primary bg-primary-light group-hover:bg-primary group-hover:text-white px-2.5 py-1.5 rounded-md flex items-center gap-1 transition-colors">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Objednať</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
