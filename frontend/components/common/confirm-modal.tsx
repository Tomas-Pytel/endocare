import React from "react";
import { AlertTriangle, X } from "lucide-react";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  isBusy?: boolean;
  reasonRequired?: boolean;
  reasonPlaceholder?: string;
  onConfirm: (reason?: string) => void;
  onCancel: () => void;
}

export const ConfirmModal = ({
  isOpen,
  title,
  message,
  children,
  confirmLabel = "Potvrdiť",
  cancelLabel = "Zrušiť",
  isDestructive = false,
  isBusy = false,
  reasonRequired = false,
  reasonPlaceholder = "Zadajte povinný dôvod...",
  onConfirm,
  onCancel,
}: ConfirmModalProps) => {
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState("");

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (reasonRequired && reason.trim().length < 3) {
      setError("Dôvod je povinný (minimálne 3 znaky)");
      return;
    }
    onConfirm(reason);
    setReason("");
    setError("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div
        className="bg-white rounded-lg border border-border shadow-xl max-w-md w-full p-5 overflow-hidden animate-in fade-in zoom-in-95"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                isDestructive
                  ? "bg-rose-50 text-danger"
                  : "bg-amber-50 text-warning"
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-foreground">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-muted leading-relaxed mb-4">{message}</p>

        {children}

        {reasonRequired && (
          <div className="mb-4">
            <label className="block text-xs font-medium text-foreground mb-1">
              Dôvod akcie <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError("");
              }}
              rows={2}
              placeholder={reasonPlaceholder}
              className={`w-full text-xs rounded-md border p-2 focus:ring-2 focus:outline-hidden ${
                error
                  ? "border-rose-300 focus:ring-rose-200"
                  : "border-border focus:ring-[#0F766E]/40 focus:border-primary"
              }`}
            />
            {error && <p className="text-[11px] text-danger mt-1">{error}</p>}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
          <button
            type="button"
            onClick={onCancel}
            disabled={isBusy}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isBusy}
            className={`px-4 py-2 text-xs font-medium text-white rounded-md shadow-xs transition-colors cursor-pointer ${
              isDestructive
                ? "bg-danger hover:bg-danger/90"
                : "bg-primary hover:bg-primary/90"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
