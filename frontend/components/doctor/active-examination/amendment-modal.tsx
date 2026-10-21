"use client";

import React from "react";

interface AmendmentModalProps {
  isOpen: boolean;
  note: string;
  onNoteChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export const AmendmentModal = ({
  isOpen,
  note,
  onNoteChange,
  onCancel,
  onConfirm,
}: AmendmentModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-lg border border-border shadow-xl max-w-md w-full p-5 animate-in fade-in">
        <h3 className="text-base font-bold text-foreground mb-2">
          Pridať dodatok k nálezu
        </h3>
        <p className="text-xs text-muted mb-3">
          Pôvodný lekársky záznam zostáva nezmenený. Váš dodatok bude pripojený
          ako nový auditovaný dokument.
        </p>
        <textarea
          rows={4}
          value={note}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder="Zadajte text dodatku (napr. dodatočné laboratórne odporúčanie, telefonická konzultácia)..."
          className="w-full text-xs rounded-md border border-border p-2.5 focus:ring-2 focus:ring-[#0F766E]/40"
          autoFocus
        />
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-border mt-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 cursor-pointer"
          >
            Zrušiť
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs cursor-pointer"
          >
            Uložiť dodatok
          </button>
        </div>
      </div>
    </div>
  );
};
