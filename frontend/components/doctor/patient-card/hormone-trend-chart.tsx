"use client";

import React, { useState } from "react";
import type { ObservationCode, VitalObservation } from "@/types/observation";
import {
  formatDate,
  formatReferenceRange,
  getInterpretationBadge,
} from "@/utils/formatters";

interface HormoneTrendChartProps {
  observations: VitalObservation[];
  codes: ObservationCode[];
  onSelectPoint?: (obs: VitalObservation) => void;
}

const ANALYTE_COLORS = [
  "#0F766E",
  "#2563EB",
  "#64748B",
  "#9333EA",
  "#CA8A04",
  "#DC2626",
];

export const HormoneTrendChart = ({
  observations,
  codes,
  onSelectPoint,
}: HormoneTrendChartProps) => {
  const [selectedAnalytes, setSelectedAnalytes] = useState<number[]>([]);
  const [hoveredPoint, setHoveredPoint] = useState<{
    obs: VitalObservation;
    x: number;
    y: number;
    code: ObservationCode;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<"chart" | "table">("chart");

  const laboratoryCodes = codes.filter(
    (code) => code.category === "laboratory",
  );
  const relevantObs = observations
    .filter(
      (observation) =>
        observation.status !== "entered_in_error" &&
        laboratoryCodes.some((code) => code.id === observation.code_id),
    )
    .sort(
      (a, b) =>
        new Date(a.effective_at).getTime() - new Date(b.effective_at).getTime(),
    );

  const analytes = laboratoryCodes
    .filter((code) =>
      relevantObs.some(
        (observation) =>
          observation.code_id === code.id && observation.value_num !== null,
      ),
    )
    .map((code, index) => ({
      code,
      color: ANALYTE_COLORS[index % ANALYTE_COLORS.length],
    }));
  const analyteIds = analytes.map(({ code }) => code.id);
  const validSelectedAnalytes = selectedAnalytes.filter((codeId) =>
    analyteIds.includes(codeId),
  );
  const activeAnalytes =
    validSelectedAnalytes.length > 0
      ? validSelectedAnalytes
      : analyteIds.slice(0, 1);

  const dateMap = new Map<
    string,
    { date: string; observations: Map<number, VitalObservation> }
  >();
  relevantObs.forEach((o) => {
    if (!dateMap.has(o.effective_at)) {
      dateMap.set(o.effective_at, {
        date: o.effective_at,
        observations: new Map<number, VitalObservation>(),
      });
    }
    const entry = dateMap.get(o.effective_at);
    entry?.observations.set(o.code_id, o);
  });

  const timeline = Array.from(dateMap.values());
  const toggleAnalyte = (codeId: number) => {
    setSelectedAnalytes((previous) => {
      const current = previous.filter((id) => analyteIds.includes(id));
      const active = current.length > 0 ? current : analyteIds.slice(0, 1);
      if (active.includes(codeId)) {
        return active.length > 1
          ? active.filter((id) => id !== codeId)
          : active;
      }
      return [...active, codeId];
    });
  };

  // Dimensions for SVG
  const width = 640;
  const height = 240;
  const padding = { top: 20, right: 30, bottom: 40, left: 45 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const primaryAnalyteId = activeAnalytes[0];
  const primaryAnalyte = analytes.find(
    ({ code }) => code.id === primaryAnalyteId,
  );
  const primaryLatestObservation = relevantObs
    .filter((observation) => observation.code_id === primaryAnalyteId)
    .pop();
  const primaryRef = primaryLatestObservation
    ? {
        low: primaryLatestObservation.ref_low,
        high: primaryLatestObservation.ref_high,
      }
    : undefined;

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
    primaryRef?.low !== null && primaryRef?.low !== undefined
      ? primaryRef.low * 1.5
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
            Vývoj laboratórnych hodnôt v čase
          </h3>
          <span className="text-xs text-muted">({timeline.length} meraní)</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Analyte Selector Chips */}
          <div className="flex items-center gap-1.5 bg-background p-1 rounded-md border border-border">
            {analytes.map(({ code, color }) => {
              const isSelected = activeAnalytes.includes(code.id);
              return (
                <button
                  key={code.id}
                  type="button"
                  onClick={() => toggleAnalyte(code.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? "bg-white text-foreground shadow-xs border border-border"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span>{code.display_sk}</span>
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
          {analytes.length === 0 ? (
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
                        Norma {primaryAnalyte?.code.display_sk}:{" "}
                        {formatReferenceRange(primaryRef, "–")}{" "}
                        {primaryAnalyte?.code.unit}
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
                {activeAnalytes.map((codeId) => {
                  const analyte = analytes.find(
                    ({ code }) => code.id === codeId,
                  );
                  if (!analyte) return null;
                  const { code, color } = analyte;

                  const points = timeline.flatMap((t, idx) => {
                    const obs = t.observations.get(codeId);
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
                        stroke={color}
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
                                code,
                              })
                            }
                            onMouseLeave={() => setHoveredPoint(null)}
                          >
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isAbnormal ? 5 : 4}
                              fill={isAbnormal ? "#EA580C" : color}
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
                  <div className="text-[11px] text-slate-300 mt-1 font-mono">
                    Norma:{" "}
                    {formatReferenceRange({
                      low: hoveredPoint.obs.ref_low,
                      high: hoveredPoint.obs.ref_high,
                    }) ?? "-"}{" "}
                    {hoveredPoint.code.unit}
                  </div>
                </div>
              )}
            </div>
          )}

          {analytes.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between text-xs text-muted pt-2 border-t border-border">
              <div className="flex items-center gap-4">
                {analytes.map(({ code, color }) => (
                  <span key={code.id} className="flex items-center gap-1.5">
                    <span
                      className="w-3 h-0.5 inline-block"
                      style={{ backgroundColor: color }}
                    />
                    {code.display_sk} ({code.unit ?? "-"})
                  </span>
                ))}
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-danger inline-block" />{" "}
                  Abnormálna hodnota
                </span>
              </div>
              <span className="text-[11px]">
                Pásmo normy pre {primaryAnalyte?.code.display_sk ?? "-"}: svetlé
                podfarbenie
              </span>
            </div>
          )}
        </div>
      ) : (
        /* Table View of Last 5 Lab Results */
        analytes.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-sm text-muted">
            Zatiaľ nie sú zaznamenané žiadne laboratórne merania.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-background text-muted border-b border-border">
                  <th className="py-2 px-3 font-semibold">Dátum odberu</th>
                  {analytes.map(({ code }) => (
                    <th key={code.id} className="py-2 px-3 font-semibold">
                      {code.display_sk} ({code.unit ?? "-"})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {timeline
                  .slice(-5)
                  .reverse()
                  .map((entry, idx) => {
                    return (
                      <tr key={idx} className="hover:bg-background">
                        <td className="py-2.5 px-3 font-mono font-medium text-foreground">
                          {formatDate(entry.date)}
                        </td>
                        {analytes.map(({ code }) => {
                          const observation = entry.observations.get(code.id);
                          return (
                            <td
                              key={code.id}
                              className="py-2.5 px-3 font-mono tabular-nums"
                            >
                              {observation?.value_num !== null &&
                              observation?.value_num !== undefined ? (
                                <span
                                  className={
                                    getInterpretationBadge(
                                      observation.interpretation,
                                    ).className
                                  }
                                >
                                  {observation.value_num.toFixed(
                                    code.decimals ?? 1,
                                  )}{" "}
                                  {observation.interpretation &&
                                    observation.interpretation !== "N" &&
                                    `(${observation.interpretation})`}
                                </span>
                              ) : (
                                "-"
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
};
