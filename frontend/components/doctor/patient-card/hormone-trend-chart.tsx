"use client";

import React, { useState } from "react";
import type {
  ObservationCode,
  ReferenceRange,
  VitalObservation,
} from "@/types/common";
import {
  formatDate,
  formatReferenceRange,
  getInterpretationBadge,
} from "@/utils/formatters";

interface HormoneTrendChartProps {
  observations: VitalObservation[];
  codes: ObservationCode[];
  referenceRanges: ReferenceRange[];
  onSelectPoint?: (obs: VitalObservation) => void;
}

export const HormoneTrendChart = ({
  observations,
  codes,
  referenceRanges,
  onSelectPoint,
}: HormoneTrendChartProps) => {
  const [selectedAnalytes, setSelectedAnalytes] = useState<number[]>([1, 2, 3]); // TSH, fT4, fT3
  const [hoveredPoint, setHoveredPoint] = useState<{
    obs: VitalObservation;
    x: number;
    y: number;
    code: ObservationCode;
    ref?: ReferenceRange;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<"chart" | "table">("chart");

  // Filter thyroid lab observations (codes 1: TSH, 2: fT4, 3: fT3)
  const relevantObs = observations
    .filter(
      (o) => [1, 2, 3].includes(o.code_id) && o.status !== "entered_in_error",
    )
    .sort(
      (a, b) =>
        new Date(a.effective_at).getTime() - new Date(b.effective_at).getTime(),
    );

  // Group by date
  const dateMap = new Map<
    string,
    { date: string; [codeId: number]: VitalObservation }
  >();
  relevantObs.forEach((o) => {
    const dStr = o.effective_at.split("T")[0];
    if (!dateMap.has(dStr)) {
      dateMap.set(dStr, { date: o.effective_at });
    }
    const entry = dateMap.get(dStr);
    if (entry) entry[o.code_id] = o;
  });

  const timeline = Array.from(dateMap.values());

  const analyteConfig: Record<
    number,
    { name: string; color: string; unit: string }
  > = {
    1: { name: "TSH", color: "#0F766E", unit: "mIU/L" },
    2: { name: "fT4", color: "#2563EB", unit: "pmol/L" },
    3: { name: "fT3", color: "#64748B", unit: "pmol/L" },
  };

  const toggleAnalyte = (codeId: number) => {
    setSelectedAnalytes((prev) =>
      prev.includes(codeId)
        ? prev.length > 1
          ? prev.filter((id) => id !== codeId)
          : prev
        : [...prev, codeId],
    );
  };

  // Dimensions for SVG
  const width = 640;
  const height = 240;
  const padding = { top: 20, right: 30, bottom: 40, left: 45 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  // Primary selected analyte for Y-axis scale and reference band (first in selected list)
  const primaryAnalyteId = selectedAnalytes[0] || 1;
  const primaryRef = referenceRanges.find(
    (r) => r.code_id === primaryAnalyteId,
  );

  // Determine Y scale based on active values
  const primaryObsValues = relevantObs.flatMap((observation) =>
    observation.code_id === primaryAnalyteId &&
    observation.value_num !== null
      ? [observation.value_num]
      : [],
  );

  const minY = 0;
  const maxY = Math.max(
    primaryRef?.high !== null && primaryRef?.high !== undefined
      ? primaryRef.high * 1.5
      : 10,
    ...primaryObsValues.map((v) => v * 1.2),
    10,
  );

  const getY = (val: number) => {
    const clamped = Math.max(minY, Math.min(val, maxY));
    return padding.top + innerHeight - (clamped / maxY) * innerHeight;
  };

  const getX = (idx: number) => {
    if (timeline.length <= 1) return padding.left + innerWidth / 2;
    return padding.left + (idx / (timeline.length - 1)) * innerWidth;
  };

  return (
    <div className="bg-white rounded-lg border border-border p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            Vývoj hormónov štítnej žľazy v čase
          </h3>
          <span className="text-xs text-muted">({timeline.length} meraní)</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Analyte Selector Chips */}
          <div className="flex items-center gap-1.5 bg-background p-1 rounded-md border border-border">
            {[1, 2, 3].map((codeId) => {
              const cfg = analyteConfig[codeId];
              const isSelected = selectedAnalytes.includes(codeId);
              return (
                <button
                  key={codeId}
                  type="button"
                  onClick={() => toggleAnalyte(codeId)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? "bg-white text-foreground shadow-xs border border-border"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: cfg.color }}
                  />
                  <span>{cfg.name}</span>
                </button>
              );
            })}
          </div>

          {/* View Tab Toggle */}
          <div className="flex items-center gap-1 bg-background p-0.5 rounded-md border border-border">
            <button
              type="button"
              onClick={() => setActiveTab("chart")}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                activeTab === "chart"
                  ? "bg-white text-primary shadow-xs"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Graf
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("table")}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                activeTab === "table"
                  ? "bg-white text-primary shadow-xs"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Posledných 5
            </button>
          </div>
        </div>
      </div>

      {activeTab === "chart" ? (
        <div className="relative">
          {timeline.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-muted">
              Zatiaľ nie sú zaznamenané žiadne laboratórne merania.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full h-auto max-h-64 font-sans select-none"
              >
                {/* Reference Area Band for primary selected analyte */}
                {primaryRef &&
                  (primaryRef.low !== null || primaryRef.high !== null) && (
                    <g className="reference-band">
                      {primaryRef.low !== null && primaryRef.high !== null && (
                        <rect
                          x={padding.left}
                          y={getY(primaryRef.high)}
                          width={innerWidth}
                          height={Math.max(
                            2,
                            getY(primaryRef.low) - getY(primaryRef.high),
                          )}
                          fill="#CCFBF1"
                          fillOpacity={0.35}
                        />
                      )}
                      {primaryRef.high !== null && (
                        <line
                          x1={padding.left}
                          y1={getY(primaryRef.high)}
                          x2={padding.left + innerWidth}
                          y2={getY(primaryRef.high)}
                          stroke="#0F766E"
                          strokeWidth={1}
                          strokeDasharray="3 3"
                          strokeOpacity={0.4}
                        />
                      )}
                      {primaryRef.low !== null && (
                        <line
                          x1={padding.left}
                          y1={getY(primaryRef.low)}
                          x2={padding.left + innerWidth}
                          y2={getY(primaryRef.low)}
                          stroke="#0F766E"
                          strokeWidth={1}
                          strokeDasharray="3 3"
                          strokeOpacity={0.4}
                        />
                      )}
                      <text
                        x={padding.left + innerWidth - 4}
                        y={
                          getY(
                            primaryRef.high !== null
                              ? primaryRef.high
                              : primaryRef.low !== null
                                ? primaryRef.low
                                : 0,
                          ) - 4
                        }
                        textAnchor="end"
                        fill="#0F766E"
                        fontSize={9}
                        className="font-mono"
                      >
                        Norma {analyteConfig[primaryAnalyteId].name}:{" "}
                        {formatReferenceRange(primaryRef, "–")}{" "}
                        {analyteConfig[primaryAnalyteId].unit}
                      </text>
                    </g>
                  )}

                {/* Y-Axis Grid Lines & Labels */}
                {[0, maxY * 0.25, maxY * 0.5, maxY * 0.75, maxY].map(
                  (val, i) => {
                    const y = getY(val);
                    return (
                      <g key={i}>
                        <line
                          x1={padding.left}
                          y1={y}
                          x2={padding.left + innerWidth}
                          y2={y}
                          stroke="#E2E8F0"
                          strokeWidth={1}
                        />
                        <text
                          x={padding.left - 6}
                          y={y + 3}
                          textAnchor="end"
                          fill="#64748B"
                          fontSize={10}
                          className="font-mono tabular-nums"
                        >
                          {val.toFixed(1)}
                        </text>
                      </g>
                    );
                  },
                )}

                {/* X-Axis Dates */}
                {timeline.map((entry, idx) => {
                  const x = getX(idx);
                  return (
                    <g key={idx}>
                      <line
                        x1={x}
                        y1={padding.top + innerHeight}
                        x2={x}
                        y2={padding.top + innerHeight + 4}
                        stroke="#94A3B8"
                        strokeWidth={1}
                      />
                      <text
                        x={x}
                        y={padding.top + innerHeight + 18}
                        textAnchor="middle"
                        fill="#64748B"
                        fontSize={10}
                        className="font-mono tabular-nums"
                      >
                        {formatDate(entry.date)}
                      </text>
                    </g>
                  );
                })}

                {/* Series lines and points */}
                {selectedAnalytes.map((codeId) => {
                  const cfg = analyteConfig[codeId];
                  const code = codes.find((c) => c.id === codeId);
                  const ref = referenceRanges.find((r) => r.code_id === codeId);

                  const points = timeline.flatMap((t, idx) => {
                    const obs = t[codeId];
                    if (!obs || obs.value_num === null) return [];
                    return [
                      {
                        x: getX(idx),
                        y: getY(obs.value_num),
                        obs,
                      },
                    ];
                  });

                  if (points.length === 0) return null;

                  const pathD = points.reduce((acc, pt, i) => {
                    return i === 0
                      ? `M ${pt.x},${pt.y}`
                      : `${acc} L ${pt.x},${pt.y}`;
                  }, "");

                  return (
                    <g key={codeId}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={cfg.color}
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {points.map((pt, i) => {
                        const isAbnormal =
                          pt.obs.interpretation &&
                          pt.obs.interpretation !== "N";

                        return (
                          <g
                            key={i}
                            className="cursor-pointer transition-transform hover:scale-125"
                            onClick={() => onSelectPoint?.(pt.obs)}
                            onMouseEnter={() =>
                              setHoveredPoint({
                                obs: pt.obs,
                                x: pt.x,
                                y: pt.y,
                                code: code || {
                                  id: codeId,
                                  code: "",
                                  display_sk: cfg.name,
                                  category: "laboratory",
                                  unit: null,
                                  decimals: null,
                                },
                                ref,
                              })
                            }
                            onMouseLeave={() => setHoveredPoint(null)}
                          >
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isAbnormal ? 5 : 4}
                              fill={isAbnormal ? "#EA580C" : cfg.color}
                              stroke="#FFFFFF"
                              strokeWidth={2}
                            />
                            {isAbnormal && (
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={8}
                                fill="none"
                                stroke="#EA580C"
                                strokeWidth={1}
                                strokeDasharray="2 2"
                              />
                            )}
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </svg>

              {/* Hover Tooltip */}
              {hoveredPoint && (
                <div
                  className="absolute pointer-events-none z-20 bg-foreground text-white text-xs rounded-md shadow-lg p-2.5 -translate-x-1/2 -translate-y-full mb-2"
                  style={{
                    left: `${(hoveredPoint.x / width) * 100}%`,
                    top: `${(hoveredPoint.y / height) * 100}%`,
                  }}
                >
                  <div className="font-semibold text-white flex items-center justify-between gap-3 mb-1">
                    <span>{hoveredPoint.code.display_sk}</span>
                    <span className="font-mono text-slate-300">
                      {formatDate(hoveredPoint.obs.effective_at)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold tabular-nums">
                      {hoveredPoint.obs.value_num !== null
                        ? hoveredPoint.obs.value_num.toFixed(
                            hoveredPoint.code.decimals ?? 2,
                          )
                        : "-"}{" "}
                      {hoveredPoint.code.unit}
                    </span>
                    {hoveredPoint.obs.interpretation &&
                      hoveredPoint.obs.interpretation !== "N" && (
                        <span
                          className={`text-[10px] px-1 py-0.5 rounded font-bold ${
                            hoveredPoint.obs.interpretation.includes("H")
                              ? "bg-rose-900/60 text-rose-200"
                              : "bg-amber-900/60 text-amber-200"
                          }`}
                        >
                          {hoveredPoint.obs.interpretation}
                        </span>
                      )}
                  </div>
                  {hoveredPoint.ref &&
                    (hoveredPoint.ref.low !== null ||
                      hoveredPoint.ref.high !== null) && (
                      <div className="text-[11px] text-slate-300 mt-1 font-mono">
                        Norma: {formatReferenceRange(hoveredPoint.ref)}{" "}
                        {hoveredPoint.code.unit}
                      </div>
                    )}
                </div>
              )}
            </div>
          )}

          {/* Chart Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-between text-xs text-muted pt-2 border-t border-border">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-primary inline-block" /> TSH
                (mIU/L)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-secondary inline-block" /> fT4
                (pmol/L)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-muted inline-block" /> fT3
                (pmol/L)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-danger inline-block" />{" "}
                Abnormálna hodnota
              </span>
            </div>
            <span className="text-[11px]">
              Pásmo normy pre {analyteConfig[primaryAnalyteId].name}: svetlé
              podfarbenie
            </span>
          </div>
        </div>
      ) : (
        /* Table View of Last 5 Thyroid Lab Results */
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-background text-muted border-b border-border">
                <th className="py-2 px-3 font-semibold">Dátum odberu</th>
                <th className="py-2 px-3 font-semibold">
                  TSH (0,270–4,200 mIU/L)
                </th>
                <th className="py-2 px-3 font-semibold">
                  fT4 (12,0–22,0 pmol/L)
                </th>
                <th className="py-2 px-3 font-semibold">
                  fT3 (3,1–6,8 pmol/L)
                </th>
                <th className="py-2 px-3 font-semibold">
                  Anti-TPO (0–34 IU/mL)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {timeline
                .slice(-5)
                .reverse()
                .map((entry, idx) => {
                  const tsh = entry[1];
                  const ft4 = entry[2];
                  const ft3 = entry[3];
                  const antiTpo = relevantObs.find(
                    (o) =>
                      o.code_id === 4 &&
                      o.effective_at.split("T")[0] === entry.date.split("T")[0],
                  );

                  return (
                    <tr key={idx} className="hover:bg-background">
                      <td className="py-2.5 px-3 font-mono font-medium text-foreground">
                        {formatDate(entry.date)}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums">
                        {tsh && tsh.value_num !== null ? (
                          <span
                            className={
                              getInterpretationBadge(tsh.interpretation)
                                .className
                            }
                          >
                            {tsh.value_num.toFixed(3)}{" "}
                            {tsh.interpretation &&
                              tsh.interpretation !== "N" &&
                              `(${tsh.interpretation})`}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums">
                        {ft4 && ft4.value_num !== null ? (
                          <span
                            className={
                              getInterpretationBadge(ft4.interpretation)
                                .className
                            }
                          >
                            {ft4.value_num.toFixed(1)}{" "}
                            {ft4.interpretation &&
                              ft4.interpretation !== "N" &&
                              `(${ft4.interpretation})`}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums">
                        {ft3 && ft3.value_num !== null ? (
                          <span
                            className={
                              getInterpretationBadge(ft3.interpretation)
                                .className
                            }
                          >
                            {ft3.value_num.toFixed(1)}{" "}
                            {ft3.interpretation &&
                              ft3.interpretation !== "N" &&
                              `(${ft3.interpretation})`}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums">
                        {antiTpo && antiTpo.value_num !== null ? (
                          <span
                            className={
                              getInterpretationBadge(antiTpo.interpretation)
                                .className
                            }
                          >
                            {antiTpo.value_num.toFixed(1)}{" "}
                            {antiTpo.interpretation &&
                              antiTpo.interpretation !== "N" &&
                              `(${antiTpo.interpretation})`}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
