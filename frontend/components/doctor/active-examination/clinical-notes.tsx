"use client";
import { FileText } from "lucide-react";

interface ClinicalNotesProps {
  isLocked: boolean;
  anamnesis: string;
  objective: string;
  evaluation: string;
  recommendations: string;
  onAnamnesisChange: (value: string) => void;
  onObjectiveChange: (value: string) => void;
  onEvaluationChange: (value: string) => void;
  onRecommendationsChange: (value: string) => void;
}

export const ClinicalNotes = ({
  isLocked,
  anamnesis,
  objective,
  evaluation,
  recommendations,
  onAnamnesisChange,
  onObjectiveChange,
  onEvaluationChange,
  onRecommendationsChange,
}: ClinicalNotesProps) => (
  <section className="bg-white rounded-lg border border-border p-5 shadow-xs space-y-4">
    <h3 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2">
      <FileText className="w-4 h-4" />
      1. Zdravotný záznam
    </h3>

    <div className="space-y-3 text-xs">
      {[
        { label: "Anamnéza", value: anamnesis, onChange: onAnamnesisChange },
        {
          label: "Objektívny nález",
          value: objective,
          onChange: onObjectiveChange,
        },
        {
          label: "Zhodnotenie / Epikrýza",
          value: evaluation,
          onChange: onEvaluationChange,
        },
        {
          label: "Odporúčania a plán liečby",
          value: recommendations,
          onChange: onRecommendationsChange,
        },
      ].map((field) => (
        <div key={field.label}>
          <label className="block font-medium text-foreground mb-1">
            {field.label}
          </label>
          <textarea
            disabled={isLocked}
            rows={2}
            value={field.value}
            onChange={(event) => field.onChange(event.target.value)}
            className="w-full text-xs rounded-md border border-border p-2.5 focus:ring-2 focus:ring-[#0F766E]/40 disabled:bg-slate-50"
          />
        </div>
      ))}
    </div>
  </section>
);
