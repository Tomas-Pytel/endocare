"use client";

import { Grid, Box, Paper, Typography, Stack, Chip } from "@mui/material";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  PieLabelRenderProps,
} from "recharts";
import PersonOffIcon from "@mui/icons-material/PersonOff";
import { Patient } from "@/types/patient";
import { Appointment } from "@/types/appointment";

interface AttendanceStatusChartProps {
  waitingCount: number;
  inProgressCount: number;
  finishedCount: number;
  noShowCount: number;
  averageWaitTime: number;
  noShowAppointments: Appointment[];
  patients: Patient[];
}

export const AttendanceStatusChart = ({
  waitingCount,
  inProgressCount,
  finishedCount,
  noShowCount,
  averageWaitTime,
  noShowAppointments,
  patients,
}: AttendanceStatusChartProps) => {
  const statusPieData = [
    { name: "V čakárni", value: waitingCount, color: "#2563EB" },
    { name: "Vo vyšetrení", value: inProgressCount, color: "#0F766E" },
    { name: "Vybavení", value: finishedCount, color: "#16A34A" },
    { name: "Neprišli", value: noShowCount, color: "#DC2626" },
  ].filter((item) => item.value > 0);

  return (
    <Grid container spacing={3} sx={{ alignItems: "center" }}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Box
          sx={{
            height: 240,
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusPieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={4}
                label={({ name, percent }: PieLabelRenderProps) =>
                  `${name} (${((percent || 0) * 100).toFixed(0)}%)`
                }
              >
                {statusPieData.map((entry, idx) => (
                  <Cell key={`slice-${idx}`} fill={entry.color} />
                ))}
              </Pie>
              <RechartsTooltip
                formatter={(val, name) => [`${val} pacientov`, name]}
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E2E8F0",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </Box>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Stack spacing={1.5}>
          <Typography
            variant="subtitle2"
            sx={{ fontWeight: 700, color: "#1E293B", fontSize: "0.9rem" }}
          >
            Prehľad dochádzky
          </Typography>

          <Paper
            elevation={0}
            sx={{
              p: 1.5,
              borderRadius: 2,
              border: "1px solid #FECDD3",
              backgroundColor: "#FFF1F2",
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 1.5,
            }}
          >
            <Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <PersonOffIcon sx={{ fontSize: 18, color: "#E11D48" }} />
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 700, color: "#9F1239", fontSize: "0.8rem" }}
                >
                  Pacienti, ktorí dnes neprišli: {noShowCount}{" "}
                  {noShowCount === 1 ? "pacient" : "pacienti"}
                </Typography>
              </Box>
              <Typography
                variant="caption"
                sx={{ color: "#475569", display: "block", mt: 0.5 }}
              >
                {noShowAppointments.length > 0
                  ? noShowAppointments
                      .map((appointment) => {
                        const patient = patients.find(
                          (p) => p.id === appointment.patient_id,
                        );
                        return patient
                          ? `${patient.family_name} ${patient.given_name}`
                          : "Neznámy pacient";
                      })
                      .join(", ")
                  : "Všetci objednaní pacienti prišli."}
              </Typography>
            </Box>
            <Chip
              size="small"
              label={noShowCount}
              color="error"
              sx={{ fontWeight: "bold", fontFamily: "monospace" }}
            />
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 1.25,
              px: 2,
              borderRadius: 2,
              border: "1px solid #E2E8F0",
              backgroundColor: "#F8FAFC",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Typography
              variant="caption"
              sx={{ color: "#64748B", fontWeight: 500 }}
            >
              Priemerný čas čakania pacientov dnes:
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontFamily: "monospace",
                fontWeight: 700,
                color: "#0F766E",
              }}
            >
              {averageWaitTime} min
            </Typography>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 1.25,
              px: 2,
              borderRadius: 2,
              border: "1px solid #E2E8F0",
              backgroundColor: "#F8FAFC",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Typography
              variant="caption"
              sx={{ color: "#64748B", fontWeight: 500 }}
            >
              Pomer vybavených k čakajúcim:
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontFamily: "monospace",
                fontWeight: 700,
                color: "#1E293B",
              }}
            >
              {finishedCount + inProgressCount} /{" "}
              {waitingCount + finishedCount + inProgressCount}
            </Typography>
          </Paper>
        </Stack>
      </Grid>
    </Grid>
  );
};
