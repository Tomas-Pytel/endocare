"use client";

import { Box, Typography, Chip } from "@mui/material";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
} from "recharts";

interface HourlyTrendChartProps {
  averageWaitTime: number;
}

export const HourlyTrendChart = ({
  averageWaitTime,
}: HourlyTrendChartProps) => {
  const hourlyData = [
    { hour: "07:00 – 08:00", avgWait: 20, patientsCount: 2 },
    { hour: "08:00 – 09:00", avgWait: 24, patientsCount: 3 },
    { hour: "09:00 – 10:00", avgWait: 15, patientsCount: 2 },
    { hour: "10:00 – 11:00", avgWait: 18, patientsCount: 1 },
    { hour: "11:00 – 12:00", avgWait: 12, patientsCount: 0 },
  ];

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          mb: 1.5,
        }}
      >
        <Typography
          variant="subtitle2"
          sx={{ fontWeight: 700, color: "#1E293B", fontSize: "0.85rem" }}
        >
          Priebeh priemernej čakacej doby počas ordinačných hodín (minúty)
        </Typography>
        <Chip
          size="small"
          label="Dnes 07:00 – 12:00"
          variant="outlined"
          sx={{ height: 20, fontSize: "0.65rem", fontFamily: "monospace" }}
        />
      </Box>

      <Box sx={{ height: 260, width: "100%" }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={hourlyData}
            margin={{ top: 15, right: 20, left: -10, bottom: 20 }}
          >
            <defs>
              <linearGradient id="waitGradientMui" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0F766E" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#0F766E" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#F1F5F9"
              vertical={false}
            />
            <XAxis
              dataKey="hour"
              tick={{ fill: "#64748B", fontSize: 11 }}
              axisLine={{ stroke: "#E2E8F0" }}
              tickLine={false}
            />
            <YAxis
              unit=" min"
              tick={{ fill: "#64748B", fontSize: 11 }}
              axisLine={{ stroke: "#E2E8F0" }}
              tickLine={false}
            />
            <RechartsTooltip
              formatter={(value: any) => [
                `${value} minút`,
                "Priemerné čakanie",
              ]}
              labelFormatter={(label) => `Časový interval: ${label}`}
              contentStyle={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #E2E8F0",
                borderRadius: "8px",
                fontSize: "12px",
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
              }}
            />
            <ReferenceLine
              y={averageWaitTime}
              stroke="#0F766E"
              strokeDasharray="4 4"
              label={{
                value: `Denný priemer: ${averageWaitTime} min`,
                fill: "#0F766E",
                fontSize: 11,
              }}
            />
            <Area
              type="monotone"
              dataKey="avgWait"
              stroke="#0F766E"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#waitGradientMui)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
};
