"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Doctor, Patient } from "@/types/common";
import { maskRc, formatDate } from "@/utils/formatters";

interface AddPatientModalProps {
  patientId?: number;
  patients?: Patient[];
  patient?: Patient;
  doctors: Doctor[];
  onClose: () => void;
  onConfirm: (doctorId: number, reason: string) => void;
}

export const AddPatientModal = ({
  patientId,
  patients = [],
  patient: propPatient,
  doctors,
  onClose,
  onConfirm,
}: AddPatientModalProps) => {
  const patient = propPatient ?? patients?.find((p) => p.id === patientId);

  const [addDoctorId, setAddDoctorId] = useState<number>(doctors[0]?.id || 1);
  const [addReason, setAddReason] = useState("");
  const [addError, setAddError] = useState("");

  const handleConfirmAdd = () => {
    if (!addReason.trim()) {
      setAddError("Zadajte príčinu návštevy");
      return;
    }
    onConfirm(addDoctorId, addReason.trim());
  };

  if (!patient) return null;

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

        {addError && (
          <div className="mb-3 p-2 bg-rose-50 border border-rose-200 text-danger text-xs rounded">
            {addError}
          </div>
        )}

        <div className="space-y-3 mb-4">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Ošetrujúci lekár <span className="text-rose-500">*</span>
            </label>
            <select
              value={addDoctorId}
              onChange={(e) => setAddDoctorId(Number(e.target.value))}
              className="w-full text-xs rounded-md border border-border p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-[#0F766E]/40"
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  MUDr. {d.family_name} ({d.specialty || "Lekár"})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Príčina návštevy <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              maxLength={255}
              value={addReason}
              onChange={(e) => {
                setAddReason(e.target.value);
                if (addError) setAddError("");
              }}
              placeholder="napr. Pravidelná kontrola, odber krvi, konzultácia..."
              className="w-full text-xs rounded-md border border-border p-2 focus:outline-hidden focus:ring-2 focus:ring-[#0F766E]/40"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Zrušiť
          </button>
          <button
            type="button"
            onClick={handleConfirmAdd}
            className="px-4 py-2 text-xs font-medium text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs transition-colors cursor-pointer"
          >
            Potvrdiť zaradenie
          </button>
        </div>
      </div>
    </div>
  );
};
