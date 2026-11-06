"use client";

import { FileText } from "lucide-react";
import type { UseFormRegisterReturn } from "react-hook-form";

interface ClinicalNotesProps {
  isLocked: boolean;
  anamnesisRegistration: UseFormRegisterReturn;
  anamnesisError?: string;
  objectiveRegistration: UseFormRegisterReturn;
  objectiveError?: string;
  evaluationRegistration: UseFormRegisterReturn;
  evaluationError?: string;
  recommendationsRegistration: UseFormRegisterReturn;
  recommendationsError?: string;
}

export const ClinicalNotes = ({
  isLocked,
  anamnesisRegistration,
  anamnesisError,
  objectiveRegistration,
  objectiveError,
  evaluationRegistration,
  evaluationError,
  recommendationsRegistration,
  recommendationsError,
}: ClinicalNotesProps) => (
  <section className="bg-white rounded-lg border border-border p-5 shadow-xs space-y-4">
    <h3 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2">
      <FileText className="w-4 h-4" />
      1. Zdravotný záznam
    </h3>

    <div className="space-y-3 text-xs">
      {[
        {
          label: "Anamnéza",
          registration: anamnesisRegistration,
          error: anamnesisError,
        },
        {
          label: "Objektívny nález",
          registration: objectiveRegistration,
          error: objectiveError,
        },
        {
          label: "Zhodnotenie / Epikrýza",
          registration: evaluationRegistration,
          error: evaluationError,
        },
        {
          label: "Odporúčania a plán liečby",
          registration: recommendationsRegistration,
          error: recommendationsError,
        },
      ].map((field) => (
        <div key={field.label}>
          <label className="block font-medium text-foreground mb-1">
            {field.label}
          </label>
          <textarea
            disabled={isLocked}
            rows={2}
            {...field.registration}
            className="w-full text-xs rounded-md border border-border p-2.5 focus:ring-2 focus:ring-[#0F766E]/40 disabled:bg-slate-50"
          />
          {field.error && (
            <p className="text-[11px] text-danger mt-1">{field.error}</p>
          )}
        </div>
      ))}
    </div>
  </section>
);
