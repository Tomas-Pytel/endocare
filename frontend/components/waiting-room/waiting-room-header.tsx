"use client";

import { Clock } from "lucide-react";
import { Doctor } from "@/types/user";

interface WaitingRoomHeaderProps {
  isDoctor: boolean;
  doctors: Doctor[];
  currentDoctorId: number;
  selectedDoctorId: number | "all";
  onDoctorSelect: (id: number | "all") => void;
}

export const WaitingRoomHeader = ({
  isDoctor,
  doctors,
  currentDoctorId,
  selectedDoctorId,
  onDoctorSelect,
}: WaitingRoomHeaderProps) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" />
          <h2 className="text-base font-bold text-foreground">
            {isDoctor ? "Moja čakáreň" : "Čakáreň ambulancie"} -{" "}
            {new Date().toLocaleDateString("sk-SK")}
          </h2>
        </div>
        <p className="text-xs text-muted mt-0.5">
          Prehľad prítomných pacientov zaradených k lekárom
        </p>
      </div>

      <div className="flex items-center gap-3">
        {/* Doctor filter tabs */}

        <div className="flex items-center gap-1 bg-background p-1 rounded-md border border-border">
          <button
            type="button"
            onClick={() => onDoctorSelect("all")}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
              selectedDoctorId === "all"
                ? "bg-white text-primary shadow-xs"
                : "text-muted hover:text-foreground"
            }`}
          >
            Všetci lekári
          </button>
          {isDoctor ? (
            <button
              type="button"
              onClick={() => onDoctorSelect(currentDoctorId)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                selectedDoctorId === currentDoctorId
                  ? "bg-white text-primary shadow-xs"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Moji pacienti
            </button>
          ) : (
            doctors.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => onDoctorSelect(doc.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  selectedDoctorId === doc.id
                    ? "bg-white text-primary shadow-xs"
                    : "text-muted hover:text-foreground"
                }`}
              >
                MUDr. {doc.family_name}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
