import { Barcode, X } from "lucide-react";

interface CollectSpecimenModalProps {
  barcode: string;
  error: string;
  onBarcodeChange: (value: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

export const CollectSpecimenModal = ({
  barcode,
  error,
  onBarcodeChange,
  onConfirm,
  onClose,
}: CollectSpecimenModalProps) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
    <div className="bg-white rounded-lg border border-border shadow-xl max-w-md w-full p-5 animate-in fade-in">
      <div className="flex items-start justify-between pb-3 border-b border-border mb-3">
        <h3 className="text-base font-bold text-foreground flex items-center gap-2">
          <Barcode className="w-5 h-5 text-primary" />
          Potvrdiť odber biologického materiálu
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {error && (
        <div className="mb-3 p-2 bg-rose-50 border border-rose-200 text-danger text-xs rounded">
          {error}
        </div>
      )}

      <div className="space-y-3 text-xs mb-4">
        <p className="text-muted">
          Naskenujte alebo zadajte čiarový kód z odberovej skúmavky (EDTA /
          sérum).
        </p>
        <div>
          <label className="block font-medium text-foreground mb-1">
            Čiarový kód skúmavky <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={barcode}
            onChange={(event) => onBarcodeChange(event.target.value)}
            placeholder="SK-2026-XXXXXX"
            className="w-full text-xs rounded-md border border-border p-2.5 font-mono focus:ring-2 focus:ring-[#0F766E]/40"
            autoFocus
          />
        </div>
        <div className="p-3 bg-background rounded-md border border-border text-muted text-[11px] leading-relaxed">
          Po potvrdení odberu sa automaticky zaznamená čas odberu a podpisujúca
          sestra. Žiadanka prejde do stavu „Čaká na výsledok“.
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
          onClick={onConfirm}
          className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs transition-colors cursor-pointer"
        >
          Potvrdiť a odoslať do labu
        </button>
      </div>
    </div>
  </div>
);
