import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import { X } from "lucide-react";
import { ConfirmModal } from "@/components/common/confirm-modal";
import { AppointmentEditForm } from "@/components/calendar/appointment-edit-form";
import {
  formatTime,
  getAppointmentStatusLabel,
  maskRc,
} from "@/utils/formatters";
import type { Patient } from "@/types/patient";
import type { Appointment, Slot } from "@/types/appointment";

interface ActiveAppointment {
  appointment: Appointment;
  slot: Slot;
  patient: Patient;
}

interface AppointmentDialogsProps {
  activeAppointment: ActiveAppointment | null;
  cancelModalOpen: boolean;
  appointmentToCancel: number | null;
  markAppointmentNoShow: (id: number) => void;
  cancelAppointment: (id: number) => void;
  setActiveAppointment: Dispatch<SetStateAction<ActiveAppointment | null>>;
  setAppointmentToCancel: Dispatch<SetStateAction<number | null>>;
  setCancelModalOpen: Dispatch<SetStateAction<boolean>>;
  onAppointmentUpdated: () => void;
}

export function AppointmentDialogs({
  activeAppointment,
  cancelModalOpen,
  appointmentToCancel,
  markAppointmentNoShow,
  cancelAppointment,
  setActiveAppointment,
  setAppointmentToCancel,
  setCancelModalOpen,
  onAppointmentUpdated,
}: AppointmentDialogsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const closeAppointment = () => {
    setIsEditing(false);
    setActiveAppointment(null);
  };

  return (
    <>
      {/* Appointment Detail Modal */}
      {activeAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-lg border border-border shadow-xl max-w-md w-full p-5 overflow-hidden animate-in fade-in">
            <div className="flex items-start justify-between pb-3 border-b border-border mb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Detail rezervovaného termínu
                </h3>
                <div className="text-xs text-primary font-mono mt-0.5">
                  Čas: {formatTime(activeAppointment.slot.start_at)} –{" "}
                  {formatTime(activeAppointment.slot.end_at)}
                </div>
              </div>
              <button
                type="button"
                onClick={closeAppointment}
                className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs mb-4">
              <div className="p-3 bg-background rounded-lg border border-border">
                <div className="text-muted block mb-0.5">Pacient:</div>
                <div className="font-bold text-sm text-foreground">
                  {activeAppointment.patient.family_name}{" "}
                  {activeAppointment.patient.given_name}
                </div>
                <div className="text-muted font-mono mt-0.5">
                  RČ: {maskRc(activeAppointment.patient.birth_number)} · Tel:{" "}
                  {activeAppointment.patient.phone || "-"}
                </div>
              </div>

              {!isEditing && (
                <>
                  <div>
                    <span className="text-muted block mb-0.5">
                      Príčina návštevy:
                    </span>
                    <span className="font-medium text-foreground">
                      {activeAppointment.appointment.reason ?? "Bez zadania"}
                    </span>
                  </div>

                  <div>
                    <span className="text-muted block mb-0.5">Poznámka:</span>
                    <span className="text-slate-600 italic">
                      {activeAppointment.appointment.note ?? "Bez poznámky"}
                    </span>
                  </div>
                </>
              )}
              {activeAppointment.appointment.status !== "booked" && (
                <div>
                  <span className="text-muted block mb-0.5">Stav:</span>
                  <span className="font-medium text-foreground">
                    {getAppointmentStatusLabel(
                      activeAppointment.appointment.status,
                    )}
                  </span>
                </div>
              )}
            </div>

            {isEditing ? (
              <AppointmentEditForm
                appointment={activeAppointment.appointment}
                onCancel={() => setIsEditing(false)}
                onSaved={(updated) => {
                  setActiveAppointment(
                    (current) =>
                      current && { ...current, appointment: updated },
                  );
                  setIsEditing(false);
                  onAppointmentUpdated();
                }}
              />
            ) : (
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-border">
                <div className="flex items-center gap-2">
                  {activeAppointment.appointment.status === "booked" && (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 cursor-pointer"
                      >
                        Upraviť
                      </button>
                      {new Date(activeAppointment.slot.start_at).getTime() <=
                        new Date().getTime() && (
                        <button
                          type="button"
                          onClick={() => {
                            markAppointmentNoShow(
                              activeAppointment.appointment.id,
                            );
                            setActiveAppointment(null);
                          }}
                          className="px-2.5 py-1.5 text-xs text-amber-700 bg-amber-50 hover:bg-amber-100 rounded border border-amber-200 transition-colors cursor-pointer"
                        >
                          Označiť nepríchod
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setAppointmentToCancel(
                            activeAppointment.appointment.id,
                          );
                          setCancelModalOpen(true);
                        }}
                        className="px-2.5 py-1.5 text-xs text-rose-700 bg-rose-50 hover:bg-rose-100 rounded border border-rose-200 transition-colors cursor-pointer"
                      >
                        Zrušiť objednávku
                      </button>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={closeAppointment}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  Zavrieť
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Cancel Appointment Modal */}
      <ConfirmModal
        isOpen={cancelModalOpen}
        title="Zrušenie objednávky termínu"
        message="Termín bude uvoľnený pre iných pacientov."
        confirmLabel="Zrušiť termín"
        cancelLabel="Ponechať"
        isDestructive={true}
        onConfirm={() => {
          if (appointmentToCancel) {
            cancelAppointment(appointmentToCancel);
            setAppointmentToCancel(null);
            setActiveAppointment(null);
          }
          setCancelModalOpen(false);
        }}
        onCancel={() => {
          setCancelModalOpen(false);
          setAppointmentToCancel(null);
        }}
      />
    </>
  );
}
