import type { Dispatch, SetStateAction } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import type { AppUser } from "@/types/common";

interface CalendarHeaderProps {
  doctors: AppUser[];
  selectedDoctorId: number;
  setSelectedDoctorId: Dispatch<SetStateAction<number>>;
}

export function CalendarHeader({
  doctors,
  selectedDoctorId,
  setSelectedDoctorId,
}: CalendarHeaderProps) {
  return (
    <>
      {/* Top Controls Header */}
      <div className="bg-white rounded-lg border border-border p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-primary" />
              <h2 className="text-base font-bold text-foreground">
                Kalendár a objednávanie termínov
              </h2>
            </div>
            <p className="text-xs text-muted mt-0.5">
              1. Vyberte deň v kalendári → 2. Otvoria sa voľné vyšetrovacie
              sloty lekára
            </p>
          </div>

          {/* Doctor Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted font-medium">Lekár:</span>
            <select
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(Number(e.target.value))}
              className="text-xs rounded-md border border-border p-2 bg-white font-medium text-foreground focus:ring-2 focus:ring-[#0F766E]/40"
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  MUDr. {d.family_name} {d.given_name} (
                  {d.specialty || "Endokrinológ"})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </>
  );
}
