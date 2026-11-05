"use client";

import { useState } from "react";
import { Doctor, Patient, Encounter } from "@/types/common";
import type { RoleCode } from "@/types/auth";
import {
  formatTime,
  formatDate,
  getEncounterStatusBadge,
  maskRc,
} from "@/utils/formatters";
import { Stethoscope, Activity, XCircle, UserCheck } from "lucide-react";
import { useRouter } from "next/navigation";

interface WaitingRoomTableProps {
  activeEncounters: Encounter[];
  patients: Patient[];
  doctors: Doctor[];
  role: RoleCode;
  onStartEncounter: (id: number) => Promise<boolean>;
  onOpenCancelModal: (id: number) => void;
}

export const WaitingRoomTable = ({
  activeEncounters,
  patients,
  doctors,
  role,
  onStartEncounter,
  onOpenCancelModal,
}: WaitingRoomTableProps) => {
  const router = useRouter();
  const [startingId, setStartingId] = useState<number | null>(null);
  const isDoctor = role === "DOCTOR";
  const isNurse = role === "NURSE";

  const navigateToPatient = (
    patientId: number,
    encounterId: number,
    target: "karta",
  ) => {
    router.push(
      `/pacienti/${patientId}/vysetrenie/${encounterId}?tab=${target}`,
    );
  };

  const openVitals = (encounterId: number) => {
    router.push(`/vitaly?encounter_id=${encounterId}`);
  };

  return (
    <div className="bg-white rounded-lg border border-border overflow-hidden shadow-xs">
      {activeEncounters.length === 0 ? (
        <div className="py-16 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <UserCheck className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            Dnes zatiaľ nikto nečaká
          </h3>
          <p className="text-xs text-muted mt-1 max-w-xs mx-auto">
            Čakáreň je v tejto chvíli prázdna. Použite vyhľadávanie vyššie pre
            zaradenie pacienta.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-background text-muted border-b border-border">
                <th className="py-3 px-4 font-semibold w-12 text-center">
                  Poradie
                </th>
                <th className="py-3 px-4 font-semibold">Meno a priezvisko</th>
                <th className="py-3 px-4 font-semibold">Dátum narodenia</th>
                <th className="py-3 px-4 font-semibold">Ošetrujúci lekár</th>
                <th className="py-3 px-4 font-semibold">Príčina návštevy</th>
                <th className="py-3 px-4 font-semibold">Čas príchodu</th>
                <th className="py-3 px-4 font-semibold">Stav</th>
                <th className="py-3 px-4 font-semibold text-right">Akcie</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {activeEncounters.map((encounter, idx) => {
                const patient = patients.find(
                  (p) => p.id === encounter.patient_id,
                );
                const doctor = doctors.find((u) => u.id === encounter.doctor_id);
                const statusBadge = getEncounterStatusBadge(encounter.status);

                return (
                  <tr
                    key={encounter.id}
                    className={`hover:bg-background transition-colors ${
                      encounter.status === "in_progress" ? "bg-blue-50/40" : ""
                    }`}
                  >
                    <td className="py-3 px-4 text-center font-mono font-bold text-muted">
                      {idx + 1}.
                    </td>
                    <td className="py-3 px-4 font-semibold text-foreground">
                      {isDoctor ? (
                        <button
                          type="button"
                          onClick={() =>
                            navigateToPatient(
                              encounter.patient_id,
                              encounter.id,
                              "karta",
                            )
                          }
                          className="hover:text-primary hover:underline text-left cursor-pointer"
                        >
                          {patient?.family_name} {patient?.given_name}
                        </button>
                      ) : isNurse ? (
                        <button
                          type="button"
                          onClick={() => openVitals(encounter.id)}
                          className="hover:text-primary hover:underline text-left cursor-pointer"
                        >
                          {patient?.family_name} {patient?.given_name}
                        </button>
                      ) : (
                        <span className="text-left">
                          {patient?.family_name} {patient?.given_name}
                        </span>
                      )}
                      <div className="text-[11px] font-normal text-slate-400 font-mono">
                        {maskRc(patient?.birth_number)}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-muted">
                      {formatDate(patient?.birth_date)}
                    </td>
                    <td className="py-3 px-4 text-foreground">
                      {doctor ? `MUDr. ${doctor.family_name}` : "Nepriradený"}
                    </td>
                    <td
                      className="py-3 px-4 text-muted max-w-xs truncate"
                      title={encounter.reason ?? undefined}
                    >
                      {encounter.reason || "-"}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-primary tabular-nums">
                      {formatTime(encounter.arrived_at)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${statusBadge.className}`}
                      >
                        {statusBadge.label}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Doctor action */}
                        {isDoctor && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (encounter.status === "arrived") {
                                setStartingId(encounter.id);
                                try {
                                  const started = await onStartEncounter(
                                    encounter.id,
                                  );
                                  if (!started) return;
                                } finally {
                                  setStartingId(null);
                                }
                              }

                              navigateToPatient(
                                encounter.patient_id,
                                encounter.id,
                                "karta",
                              );
                            }}
                            disabled={startingId === encounter.id}
                            className="px-2.5 py-1.5 bg-primary hover:bg-primary/90 text-white rounded text-xs font-medium flex items-center gap-1 shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Stethoscope className="w-3.5 h-3.5" />
                            <span>Otvoriť pacienta</span>
                          </button>
                        )}

                        {/* Nurse action */}
                        {isNurse && (
                          <button
                            type="button"
                            onClick={() => openVitals(encounter.id)}
                            className="px-2.5 py-1.5 bg-secondary hover:bg-secondary/90 text-white rounded text-xs font-medium flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                          >
                            <Activity className="w-3.5 h-3.5" />
                            <span>Zapísať vitály</span>
                          </button>
                        )}

                        {/* Cancel action */}
                        {!isDoctor && encounter.status === "arrived" && (
                          <button
                            type="button"
                            onClick={() => onOpenCancelModal(encounter.id)}
                            className="px-2 py-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded text-xs transition-colors cursor-pointer"
                            title="Zrušiť zaradenie z čakárne"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
