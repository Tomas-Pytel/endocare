"use client";

import { Box, Typography, Stack, Chip, Paper, Divider } from "@mui/material";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ReferenceLine,
  Cell,
} from "recharts";

interface ChartData {
  id: number;
  name: string;
  fullName: string;
  arrivedTimeStr: string;
  startTimeStr: string;
  waitMinutes: number;
  reason: string;
}

interface CustomBarTooltipProps {
  active?: boolean;
  payload?: { payload: ChartData }[];
}

interface WaitTimeBarChartProps {
  patientWaitStats: ChartData[];
  averageWaitTime: number;
}

const CustomBarTooltip = ({ active, payload }: CustomBarTooltipProps) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <Paper
        elevation={3}
        sx={{
          p: 1.5,
          border: "1px solid #E2E8F0",
          backgroundColor: "#FFFFFF",
          borderRadius: 2,
          minWidth: 200,
        }}
      >
        <Typography
          variant="subtitle2"
          sx={{ fontWeight: 700, color: "#1E293B", mb: 0.5 }}
        >
          {data.fullName}
        </Typography>
        <Typography
          variant="caption"
          sx={{ display: "block", color: "#64748B" }}
        >
          Príchod:{" "}
          <Box
            component="span"
            sx={{ fontFamily: "monospace", fontWeight: 600, color: "#1E293B" }}
          >
            {data.arrivedTimeStr}
          </Box>
        </Typography>
        <Typography
          variant="caption"
          sx={{ display: "block", color: "#64748B" }}
        >
          Začiatok:{" "}
          <Box
            component="span"
            sx={{ fontFamily: "monospace", fontWeight: 600, color: "#1E293B" }}
          >
            {data.startTimeStr}
          </Box>
        </Typography>
        <Divider sx={{ my: 0.75 }} />
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Typography
            variant="caption"
            sx={{ fontWeight: 600, color: "#0F766E" }}
          >
            Čakacia doba:
          </Typography>
          <Chip
            size="small"
            label={`${data.waitMinutes} min`}
            color={
              data.waitMinutes > 30
                ? "warning"
                : data.waitMinutes > 20
                  ? "secondary"
                  : "primary"
            }
            sx={{ height: 20, fontSize: "0.7rem", fontWeight: 700 }}
          />
        </Box>
        <Typography
          variant="caption"
          sx={{
            display: "block",
            color: "#94A3B8",
            fontStyle: "italic",
            mt: 0.5,
          }}
        >
          {data.reason}
        </Typography>
      </Paper>
    );
  }
  return null;
};

export const WaitTimeBarChart = ({
  patientWaitStats,
  averageWaitTime,
}: WaitTimeBarChartProps) => {
  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          alignItems: { xs: "flex-start", sm: "center" },
          justifyContent: "space-between",
          gap: 1,
          mb: 1.5,
        }}
      >
        <Typography
          variant="subtitle2"
          sx={{ fontWeight: 700, color: "#1E293B", fontSize: "0.85rem" }}
        >
          Dĺžka čakania jednotlivých pacientov v minútach dnes
        </Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Chip
            size="small"
            label="≤ 20 min (V norme)"
            sx={{
              height: 20,
              fontSize: "0.65rem",
              fontWeight: 600,
              backgroundColor: "#CCFBF1",
              color: "#0F766E",
            }}
          />
          <Chip
            size="small"
            label="21 – 30 min"
            sx={{
              height: 20,
              fontSize: "0.65rem",
              fontWeight: 600,
              backgroundColor: "#DBEAFE",
              color: "#2563EB",
            }}
          />
          <Chip
            size="small"
            label="> 30 min (Zvýšené)"
            sx={{
              height: 20,
              fontSize: "0.65rem",
              fontWeight: 600,
              backgroundColor: "#FEF3C7",
              color: "#D97706",
            }}
          />
        </Stack>
      </Box>

      <Box sx={{ height: 260, width: "100%" }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={patientWaitStats}
            margin={{ top: 15, right: 20, left: -10, bottom: 20 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#F1F5F9"
              vertical={false}
            />
            <XAxis
              dataKey="name"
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
            <RechartsTooltip content={<CustomBarTooltip />} />
            <ReferenceLine
              y={averageWaitTime}
              stroke="#0F766E"
              strokeDasharray="4 4"
              label={{
                value: `Priemer: ${averageWaitTime} min`,
                fill: "#0F766E",
                fontSize: 11,
                position: "top",
              }}
            />
            <ReferenceLine
              y={30}
              stroke="#DC2626"
              strokeDasharray="3 3"
              strokeOpacity={0.6}
              label={{
                value: "Limit: 30 min",
                fill: "#DC2626",
                fontSize: 10,
                position: "insideTopRight",
              }}
            />
            <Bar dataKey="waitMinutes" radius={[6, 6, 0, 0]} barSize={36}>
              {patientWaitStats.map((entry, index) => {
                let barColor = "#0F766E";
                if (entry.waitMinutes > 30) barColor = "#F59E0B";
                else if (entry.waitMinutes > 20) barColor = "#2563EB";
                return <Cell key={`cell-${index}`} fill={barColor} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
};
