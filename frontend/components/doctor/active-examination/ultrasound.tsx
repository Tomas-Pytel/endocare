"use client";

import { Scan } from "lucide-react";
import type { UseFormRegisterReturn } from "react-hook-form";

interface UltrasoundProps {
  isLocked: boolean;
  rightLobeVolRegistration: UseFormRegisterReturn;
  rightLobeVolError?: string;
  leftLobeVolRegistration: UseFormRegisterReturn;
  leftLobeVolError?: string;
  tiradsRegistration: UseFormRegisterReturn;
  tiradsError?: string;
  findingsRegistration: UseFormRegisterReturn;
  findingsError?: string;
}

export const Ultrasound = ({
  isLocked,
  rightLobeVolRegistration,
  rightLobeVolError,
  leftLobeVolRegistration,
  leftLobeVolError,
  tiradsRegistration,
  tiradsError,
  findingsRegistration,
  findingsError,
}: UltrasoundProps) => (
  <section className="bg-white rounded-lg border border-border p-5 shadow-xs space-y-4">
    <h3 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2">
      <Scan className="w-4 h-4" />
      3. Ultrazvukový nález štítnej žľazy (USG_THYROID)
    </h3>

    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
      <div>
        <label className="block font-medium text-foreground mb-1">
          Objem pravého laloka (mL)
        </label>
        <input
          type="number"
          step="0.1"
          disabled={isLocked}
          {...rightLobeVolRegistration}
          className="w-full text-xs rounded-md border border-border p-2 font-mono tabular-nums disabled:bg-slate-50"
        />
        {rightLobeVolError && (
          <p className="text-[11px] text-danger mt-1">{rightLobeVolError}</p>
        )}
      </div>

      <div>
        <label className="block font-medium text-foreground mb-1">
          Objem ľavého laloka (mL)
        </label>
        <input
          type="number"
          step="0.1"
          disabled={isLocked}
          {...leftLobeVolRegistration}
          className="w-full text-xs rounded-md border border-border p-2 font-mono tabular-nums disabled:bg-slate-50"
        />
        {leftLobeVolError && (
          <p className="text-[11px] text-danger mt-1">{leftLobeVolError}</p>
        )}
      </div>

      <div>
        <label className="block font-medium text-foreground mb-1">
          Kategória EU-TIRADS
        </label>
        <select
          disabled={isLocked}
          {...tiradsRegistration}
          className="w-full text-xs rounded-md border border-border p-2 bg-white disabled:bg-slate-50"
        >
          <option value="">Neuvedené</option>
          <option value="1">EU-TIRADS 1 (Normálny nález / Benígne)</option>
          <option value="2">EU-TIRADS 2 (Benígny uzol)</option>
          <option value="3">EU-TIRADS 3 (Nízke riziko malignity)</option>
          <option value="4">EU-TIRADS 4 (Stredné riziko malignity)</option>
          <option value="5">EU-TIRADS 5 (Vysoké riziko malignity)</option>
        </select>
        {tiradsError && (
          <p className="text-[11px] text-danger mt-1">{tiradsError}</p>
        )}
      </div>

      <div className="sm:col-span-3">
        <label className="block font-medium text-foreground mb-1">
          Popis štruktúry a nálezu
        </label>
        <textarea
          rows={2}
          disabled={isLocked}
          {...findingsRegistration}
          className="w-full text-xs rounded-md border border-border p-2.5 focus:ring-2 focus:ring-[#0F766E]/40 disabled:bg-slate-50"
        />
        {findingsError && (
          <p className="text-[11px] text-danger mt-1">{findingsError}</p>
        )}
      </div>
    </div>
  </section>
);
