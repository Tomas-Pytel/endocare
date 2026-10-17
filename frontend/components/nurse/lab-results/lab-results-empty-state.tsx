import { CheckCircle2 } from "lucide-react";

interface LabResultsEmptyStateProps {
  onGoToOrders: () => void;
  onViewPatientResults: () => void;
}

export const LabResultsEmptyState = ({
  onGoToOrders,
  onViewPatientResults,
}: LabResultsEmptyStateProps) => (
  <div className="bg-white rounded-lg border border-border p-12 text-center shadow-xs">
    <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
      <CheckCircle2 className="w-6 h-6" />
    </div>
    <h3 className="text-sm font-semibold text-foreground">
      Všetky odobraté žiadanky sú spracované
    </h3>
    <p className="text-xs text-muted mt-1 max-w-sm mx-auto">
      V tejto chvíli nečaká žiadna žiadanka na zápis výsledkov. Nové žiadanky a
      odbery môžete spravovať v sekcii Lab. žiadanky.
    </p>
    <div className="flex items-center justify-center gap-3 mt-4">
      <button
        type="button"
        onClick={onGoToOrders}
        className="px-4 py-2 bg-white text-slate-700 border border-border rounded-md text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
      >
        Prejsť na žiadanky
      </button>
      <button
        type="button"
        onClick={onViewPatientResults}
        className="px-4 py-2 bg-primary text-white rounded-md text-xs font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
      >
        Pozrieť výsledky v karte pacienta →
      </button>
    </div>
  </div>
);
