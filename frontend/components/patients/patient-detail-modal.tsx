"use client";

import { ConsentScope, Patient } from "@/types/patient";
import { Doctor } from "@/types/user";
import { Encounter } from "@/types/encounter";
import { RoleCode } from "@/types/auth";
import {
  formatDate,
  formatDateTime,
  formatAddress,
  getEncounterStatusBadge,
  getInsurerName,
  maskRc,
} from "@/utils/formatters";
import { Calendar, X } from "lucide-react";
import { PatientConsentList } from "@/components/patients/patient-consent-list";

interface PatientDetailModalProps {
  patient: Patient;
  encounters: Encounter[];
  isEncountersLoading: boolean;
  encountersError: string | null;
  doctors: Doctor[];
  role?: RoleCode;
  isDoctor: boolean;
  error?: string | null;
  onClose: () => void;
  onRevokeConsent: (consentKey: ConsentScope) => void;
  onGrantConsent: (consentKey: ConsentScope) => void;
}

export const PatientDetailModal = ({
  patient,
  encounters,
  isEncountersLoading,
  encountersError,
  doctors,
  isDoctor,
  error,
  onClose,
  onRevokeConsent,
  onGrantConsent,
}: PatientDetailModalProps) => {
  const address = formatAddress(patient.address);

  return (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
    <div className="bg-white rounded-lg border border-border shadow-xl max-w-2xl w-full p-6 my-8 animate-in fade-in">
      {/** Patient Header */}
      <div className="flex items-start justify-between pb-3 border-b border-border mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-foreground">
              {patient.family_name} {patient.given_name}
            </h3>
            <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">
              {getInsurerName(patient.insurer_code)}
            </span>
          </div>
          <div className="text-xs text-muted flex items-center gap-2 mt-1 font-mono">
            <span>Dátum narodenia: {formatDate(patient.birth_date)}</span>
            <span>·</span>
            <span>RČ: {maskRc(patient.birth_number)}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-4">
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        {/** Contact Information */}
        <div className="grid grid-cols-2 gap-4 text-xs bg-background p-3.5 rounded-lg border border-border">
          <div>
            <span className="text-muted block mb-0.5">Telefón:</span>
            <span className="font-semibold text-foreground font-mono">
              {patient.phone || "Nezadaný"}
            </span>
          </div>
          <div>
            <span className="text-muted block mb-0.5">E-mail:</span>
            <span className="font-semibold text-foreground">
              {patient.email || "Nezadaný"}
            </span>
          </div>
          <div className="col-span-2">
            <span className="text-muted block mb-0.5">
              Adresa trvalého bydliska:
            </span>
            <span className="font-medium text-foreground">
              {address || "Nezadaná"}
            </span>
          </div>
        </div>

        <PatientConsentList
          patient={patient}
          isDoctor={isDoctor}
          onRevoke={onRevokeConsent}
          onGrant={onGrantConsent}
        />

        {/** Patient Visit History */}
        <div>
          <h4 className="text-xs font-bold text-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-primary" />
            Zoznam návštev pacienta (ambulantná história)
          </h4>
          {isEncountersLoading ? (
            <p role="status" className="text-sm text-muted">
              Načítavam návštevy...
            </p>
          ) : encountersError ? (
            <p role="alert" className="text-sm text-danger">
              {encountersError}
            </p>
          ) : encounters.length === 0 ? (
            <p className="text-sm text-muted">
              Pacient zatiaľ nemá žiadne návštevy.
            </p>
          ) : (
            <div className="border border-border rounded-md overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-background text-muted border-b border-border">
                    <th className="py-2 px-3 font-semibold">Dátum a čas</th>
                    <th className="py-2 px-3 font-semibold">Lekár</th>
                    <th className="py-2 px-3 font-semibold">Príčina návštevy</th>
                    <th className="py-2 px-3 font-semibold">Stav</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {encounters.map((encounter) => {
                    const doctor = doctors.find(
                      (user) => user.id === encounter.doctor_id,
                    );
                    const statusBadge = getEncounterStatusBadge(encounter.status);
                    return (
                      <tr key={encounter.id}>
                        <td className="py-2 px-3 font-mono tabular-nums text-foreground">
                          {formatDateTime(encounter.arrived_at)}
                        </td>
                        <td className="py-2 px-3 text-foreground">
                          {doctor ? `MUDr. ${doctor.family_name}` : "-"}
                        </td>
                        <td className="py-2 px-3 text-muted">
                          {encounter.reason || "-"}
                        </td>
                        <td className="py-2 px-3">
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded ${statusBadge.className}`}
                          >
                            {statusBadge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/** Modal Actions */}
      <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border mt-4">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
        >
          Zavrieť detail
        </button>
      </div>
    </div>
  </div>
  );
};
