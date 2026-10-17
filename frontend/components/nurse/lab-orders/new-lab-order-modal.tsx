import React from "react";
import { AlertCircle, X } from "lucide-react";
import type {
  Encounter,
  LabOrderPriority,
  ObservationCode,
  Patient,
} from "@/types/common";
import { maskRc } from "../../../utils/formatters";

interface NewLabOrderModalProps {
  patients: Patient[];
  encounters: Encounter[];
  labCodes: ObservationCode[];
  selectedPatientId: number;
  onPatientChange: (patientId: number) => void;
  selectedItems: number[];
  onToggleItem: (id: number) => void;
  priority: LabOrderPriority;
  onPriorityChange: (priority: LabOrderPriority) => void;
  fasting: boolean;
  onFastingChange: (fasting: boolean) => void;
  orderNote: string;
  onOrderNoteChange: (note: string) => void;
  onSubmit: (event: React.FormEvent) => void;
  onClose: () => void;
}

export const NewLabOrderModal = ({
  patients,
  encounters,
  labCodes,
  selectedPatientId,
  onPatientChange,
  selectedItems,
  onToggleItem,
  priority,
  onPriorityChange,
  fasting,
  onFastingChange,
  orderNote,
  onOrderNoteChange,
  onSubmit,
  onClose,
}: NewLabOrderModalProps) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
    <div className="bg-white rounded-lg border border-border shadow-xl max-w-lg w-full p-6 animate-in fade-in">
      <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
        <h3 className="text-base font-bold text-foreground">
          Nová laboratórna žiadanka
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block font-medium text-foreground mb-1">
            Výber pacienta (len prítomní v čakárni){" "}
            <span className="text-rose-500">*</span>
          </label>
          {patients.length === 0 ? (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-md text-xs space-y-1">
              <div className="font-semibold flex items-center gap-1.5 text-amber-800">
                <AlertCircle className="w-4 h-4" />
                <span>Žiadny pacient momentálne nie je v čakárni</span>
              </div>
              <p className="text-[11px] text-amber-700">
                Laboratórnu žiadanku na odber krvi je možné vystaviť výlučne
                pacientovi, ktorý je prítomný v ambulancii. Najskôr zaraďte
                pacienta do čakárne.
              </p>
            </div>
          ) : (
            <select
              value={selectedPatientId}
              onChange={(event) => onPatientChange(Number(event.target.value))}
              className="w-full text-xs rounded-md border border-border p-2 bg-white focus:ring-2 focus:ring-[#0F766E]/40"
            >
              {patients.map((patient) => {
                const encounter = encounters.find(
                  (item) =>
                    item.patient_id === patient.id &&
                    (item.status === "arrived" ||
                      item.status === "in_progress"),
                );
                return (
                  <option key={patient.id} value={patient.id}>
                    {patient.family_name} {patient.given_name} (
                    {maskRc(patient.rc)}) — Stav:{" "}
                    {encounter?.status === "in_progress"
                      ? "Vo vyšetrení"
                      : "Prítomný"}
                  </option>
                );
              })}
            </select>
          )}
        </div>

        <div>
          <label className="block font-medium text-foreground mb-1.5">
            Požadované analyty (odberové vyšetrenia){" "}
            <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 gap-2 bg-background p-3 rounded-md border border-border">
            {labCodes.map((code) => {
              const checked = selectedItems.includes(code.id);
              return (
                <label
                  key={code.id}
                  className={`flex items-center gap-2 p-2 rounded border cursor-pointer select-none transition-colors ${
                    checked
                      ? "bg-primary-light/50 border-primary text-primary font-semibold"
                      : "bg-white border-border text-foreground"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleItem(code.id)}
                    className="rounded text-primary focus:ring-[#0F766E]"
                  />
                  <span>{code.display_sk}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-medium text-foreground mb-1">
              Priorita
            </label>
            <select
              value={priority}
              onChange={(event) =>
                onPriorityChange(event.target.value as LabOrderPriority)
              }
              className="w-full text-xs rounded-md border border-border p-2 bg-white focus:ring-2 focus:ring-[#0F766E]/40"
            >
              <option value="routine">Rutinná (do 4 hodín)</option>
              <option value="urgent">Statim (Urgentné do 60 min)</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-foreground mb-1">
              Režim odberu
            </label>
            <label className="flex items-center gap-2 mt-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={fasting}
                onChange={(event) => onFastingChange(event.target.checked)}
                className="rounded text-primary focus:ring-[#0F766E]"
              />
              <span className="text-foreground">Odber nalačno</span>
            </label>
          </div>
        </div>

        <div>
          <label className="block font-medium text-foreground mb-1">
            Poznámka pre laboratórium
          </label>
          <input
            type="text"
            value={orderNote}
            onChange={(event) => onOrderNoteChange(event.target.value)}
            placeholder="napr. Kontrola pred vyšetrením lekára"
            className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-[#0F766E]/40"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Zrušiť
          </button>
          <button
            type="submit"
            disabled={patients.length === 0}
            className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed rounded-md shadow-xs transition-colors cursor-pointer"
          >
            Vytvoriť žiadanku
          </button>
        </div>
      </form>
    </div>
  </div>
);
