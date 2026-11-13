import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatDate, getLocalDateKey } from "@/utils/formatters";
import type { Dispatch, SetStateAction } from "react";

interface CalendarDay {
  dateStr: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isWeekend: boolean;
}

interface MonthCalendarProps {
  monthNames: string[];
  dayNames: string[];
  currentMonth: number;
  currentYear: number;
  selectedDate: string;
  calendarDays: CalendarDay[];
  handlePrevMonth: () => void;
  handleNextMonth: () => void;
  setCurrentMonth: Dispatch<SetStateAction<number>>;
  setCurrentYear: Dispatch<SetStateAction<number>>;
  onSelectDate: (date: string) => void;
}

export function MonthCalendar({
  monthNames,
  dayNames,
  currentMonth,
  currentYear,
  selectedDate,
  calendarDays,
  handlePrevMonth,
  handleNextMonth,
  setCurrentMonth,
  setCurrentYear,
  onSelectDate,
}: MonthCalendarProps) {
  return (
    <>
      {/* Main Container: 1. Month Calendar Grid (prominent first step) */}
      <div className="bg-white rounded-lg border border-border p-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-border mb-4">
          <div className="flex items-center gap-3">
            <h3 className="text-base font-bold text-foreground">
              {monthNames[currentMonth]} {currentYear}
            </h3>
            <span className="text-xs text-muted hidden sm:inline">
              (Vybraný deň:{" "}
              <strong className="text-primary">
                {formatDate(selectedDate)}
              </strong>
              )
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 border border-border rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
              title="Predchádzajúci mesiac"
            >
              <ChevronLeft className="w-4 h-4 text-slate-600" />
            </button>
            <button
              type="button"
              onClick={() => {
                const todayKey = getLocalDateKey();
                const today = new Date();
                setCurrentYear(today.getFullYear());
                setCurrentMonth(today.getMonth());
                onSelectDate(todayKey);
              }}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 border border-border rounded-md cursor-pointer"
            >
              Dnes
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 border border-border rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
              title="Nasledujúci mesiac"
            >
              <ChevronRight className="w-4 h-4 text-slate-600" />
            </button>
          </div>
        </div>

        {/* Days of week header */}
        <div className="grid grid-cols-7 gap-1 text-center font-semibold text-xs text-muted mb-2">
          {dayNames.map((name, i) => (
            <div
              key={name}
              className={`py-1.5 ${i >= 5 ? "text-slate-400" : "text-slate-700"}`}
            >
              {name}
            </div>
          ))}
        </div>

        {/* Calendar Days Matrix */}
        <div className="grid grid-cols-7 gap-1.5">
          {calendarDays.map((day, idx) => {
            const isSelected = selectedDate === day.dateStr;
            const isToday = day.dateStr === getLocalDateKey();

            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onSelectDate(day.dateStr);
                }}
                className={`min-h-17 sm:min-h-19 p-2 rounded-lg border text-left flex flex-col justify-between transition-all cursor-pointer relative group ${
                  isSelected
                    ? "border-primary bg-primary-light/60 shadow-xs ring-2 ring-primary/40 z-10"
                    : day.isCurrentMonth
                      ? day.isWeekend
                        ? "border-slate-200 bg-slate-50/70 text-slate-400 hover:border-slate-300"
                        : "border-border bg-white text-foreground hover:border-primary/50 hover:bg-slate-50/50"
                      : "border-transparent bg-transparent text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={`text-xs font-mono font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                      isSelected
                        ? "bg-primary text-white shadow-xs"
                        : isToday
                          ? "border border-primary text-primary"
                          : ""
                    }`}
                  >
                    {day.dayNumber}
                  </span>

                  {isToday && (
                    <span className="text-[9px] font-semibold text-primary bg-white/80 px-1 rounded hidden sm:inline">
                      Dnes
                    </span>
                  )}
                </div>

                {/* Slot availability tag */}
                {day.isCurrentMonth && !day.isWeekend && (
                  <div className="mt-1">
                    <span
                      className={`text-[10px] font-medium px-1.5 py-0.5 rounded block truncate ${
                        isSelected
                          ? "bg-primary text-white"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                      }`}
                    >
                      Voľné termíny
                    </span>
                  </div>
                )}
                {day.isWeekend && day.isCurrentMonth && (
                  <span className="text-[10px] text-slate-400 italic">
                    Víkend
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
