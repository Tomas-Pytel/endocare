"use client";

import { Scan } from "lucide-react";

interface UltrasoundProps {
  isLocked: boolean;
  rightLobeVol: string;
  leftLobeVol: string;
  tirads: number | null;
  findings: string;
  onRightLobeVolChange: (value: string) => void;
  onLeftLobeVolChange: (value: string) => void;
  onTiradsChange: (value: number | null) => void;
  onFindingsChange: (value: string) => void;
}

export const Ultrasound = ({
  isLocked,
  rightLobeVol,
  leftLobeVol,
  tirads,
  findings,
  onRightLobeVolChange,
  onLeftLobeVolChange,
  onTiradsChange,
  onFindingsChange,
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
          value={rightLobeVol}
          onChange={(event) => onRightLobeVolChange(event.target.value)}
          className="w-full text-xs rounded-md border border-border p-2 font-mono tabular-nums disabled:bg-slate-50"
        />
      </div>

      <div>
        <label className="block font-medium text-foreground mb-1">
          Objem ľavého laloka (mL)
        </label>
        <input
          type="number"
          step="0.1"
          disabled={isLocked}
          value={leftLobeVol}
          onChange={(event) => onLeftLobeVolChange(event.target.value)}
          className="w-full text-xs rounded-md border border-border p-2 font-mono tabular-nums disabled:bg-slate-50"
        />
      </div>

      <div>
        <label className="block font-medium text-foreground mb-1">
          Kategória EU-TIRADS
        </label>
        <select
          disabled={isLocked}
          value={tirads ?? ""}
          onChange={(event) =>
            onTiradsChange(
              event.target.value === "" ? null : Number(event.target.value),
            )
          }
          className="w-full text-xs rounded-md border border-border p-2 bg-white disabled:bg-slate-50"
        >
          <option value="">Neuvedené</option>
          <option value={1}>EU-TIRADS 1 (Normálny nález / Benígne)</option>
          <option value={2}>EU-TIRADS 2 (Benígny uzol)</option>
          <option value={3}>EU-TIRADS 3 (Nízke riziko malignity)</option>
          <option value={4}>EU-TIRADS 4 (Stredné riziko malignity)</option>
          <option value={5}>EU-TIRADS 5 (Vysoké riziko malignity)</option>
        </select>
      </div>

      <div className="sm:col-span-3">
        <label className="block font-medium text-foreground mb-1">
          Popis štruktúry a nálezu
        </label>
        <textarea
          rows={2}
          disabled={isLocked}
          value={findings}
          onChange={(event) => onFindingsChange(event.target.value)}
          className="w-full text-xs rounded-md border border-border p-2.5 focus:ring-2 focus:ring-[#0F766E]/40 disabled:bg-slate-50"
        />
      </div>
    </div>
  </section>
);
