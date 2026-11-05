import type { Dispatch, SetStateAction } from "react";
import { Search, X } from "lucide-react";
import { formatDate, formatTime, maskRc } from "@/utils/formatters";
import type { Patient, Slot } from "@/types/common";

interface BookingDialogProps {
  bookingSlot: Slot;
  selectedDate: string;
  bookingError: string;
  patientSearch: string;
  searchedPatients: Patient[];
  selectedPatientId: number | null;
  bookingReason: string;
  bookingNote: string;
  setBookingSlot: Dispatch<SetStateAction<Slot | null>>;
  setPatientSearch: Dispatch<SetStateAction<string>>;
  setSelectedPatientId: Dispatch<SetStateAction<number | null>>;
  setBookingReason: Dispatch<SetStateAction<string>>;
  setBookingNote: Dispatch<SetStateAction<string>>;
  handleConfirmBooking: () => void;
}

export function BookingDialog({
  bookingSlot,
  selectedDate,
  bookingError,
  patientSearch,
  searchedPatients,
  selectedPatientId,
  bookingReason,
  bookingNote,
  setBookingSlot,
  setPatientSearch,
  setSelectedPatientId,
  setBookingReason,
  setBookingNote,
  handleConfirmBooking,
}: BookingDialogProps) {
  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
        <div className="bg-white rounded-lg border border-border shadow-xl max-w-md w-full p-5 overflow-hidden animate-in fade-in">
          <div className="flex items-start justify-between pb-3 border-b border-border mb-3">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Objednať pacienta na termín
              </h3>
              <div className="text-xs text-primary font-mono mt-0.5">
                Čas: {formatTime(bookingSlot.start_at)} –{" "}
                {formatTime(bookingSlot.end_at)} ({formatDate(selectedDate)})
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBookingSlot(null)}
              className="text-slate-400 hover:text-slate-600 p-1 rounded cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {bookingError && (
            <div className="mb-3 p-2 bg-rose-50 border border-rose-200 text-danger text-xs rounded">
              {bookingError}
            </div>
          )}

          <div className="space-y-3.5">
            {/* Patient Search */}
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Vyhľadať pacienta <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  placeholder="Meno, priezvisko alebo rodné číslo..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-border focus:ring-2 focus:ring-primary/40"
                />
              </div>

              {searchedPatients.length > 0 && (
                <div className="mt-1 border border-border rounded-md max-h-36 overflow-y-auto divide-y divide-border bg-white">
                  {searchedPatients.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => {
                        setSelectedPatientId(p.id);
                        setPatientSearch(`${p.family_name} ${p.given_name}`);
                      }}
                      className={`p-2 text-xs cursor-pointer flex items-center justify-between hover:bg-primary-light/40 ${
                        selectedPatientId === p.id
                          ? "bg-primary-light text-primary font-semibold"
                          : ""
                      }`}
                    >
                      <div>
                        {p.family_name} {p.given_name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {maskRc(p.birth_number)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reason */}
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Príčina návštevy <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                maxLength={255}
                value={bookingReason}
                onChange={(e) => setBookingReason(e.target.value)}
                placeholder="napr. Kontrola po úprave dávky Euthyrox"
                className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-primary/40"
              />
            </div>

            {/* Note */}
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Interná poznámka
              </label>
              <textarea
                rows={2}
                value={bookingNote}
                onChange={(e) => setBookingNote(e.target.value)}
                placeholder="napr. Priniesť kartu od obvodného lekára"
                className="w-full text-xs rounded-md border border-border p-2 focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border mt-4">
            <button
              type="button"
              onClick={() => setBookingSlot(null)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-border rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Zrušiť
            </button>
            <button
              type="button"
              onClick={handleConfirmBooking}
              className="px-4 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-md shadow-xs transition-colors cursor-pointer"
            >
              Rezervovať termín
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
