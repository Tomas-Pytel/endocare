"use client";

import { Grid, Paper, Box, Typography } from "@mui/material";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import PersonOffIcon from "@mui/icons-material/PersonOff";
import PeopleIcon from "@mui/icons-material/People";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlined";
import { Patient } from "@/types/patient";
import { Appointment } from "@/types/appointment";

interface KpiCardsProps {
  averageWaitTime: number;
  waitingCount: number;
  inProgressCount: number;
  finishedCount: number;
  noShowCount: number;
  patients: Patient[];
  noShowAppointments: Appointment[];
  totalPlanned: number;
}

export const KpiCards = ({
  averageWaitTime,
  waitingCount,
  inProgressCount,
  finishedCount,
  noShowCount,
  patients,
  noShowAppointments,
  totalPlanned,
}: KpiCardsProps) => {
  return (
    <Box
      sx={{
        p: 2,
        px: { xs: 2, sm: 2.5 },
        backgroundColor: "#FFFFFF",
        borderBottom: "1px solid #E2E8F0",
      }}
    >
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 2.5,
              border: "1px solid #E2E8F0",
              backgroundColor: "#F8FAFC",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                mb: 1,
              }}
            >
              <Typography
                variant="caption"
                sx={{ fontWeight: 600, color: "#64748B" }}
              >
                Priemerná čakacia doba
              </Typography>
              <Box
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: 1.5,
                  backgroundColor: "#CCFBF1",
                  color: "#0F766E",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AccessTimeIcon sx={{ fontSize: 18 }} />
              </Box>
            </Box>

            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  fontFamily: "monospace",
                  color: "#0F766E",
                  lineHeight: 1,
                }}
              >
                {averageWaitTime}
              </Typography>
              <Typography
                variant="body2"
                sx={{ fontWeight: 600, color: "#64748B" }}
              >
                minút
              </Typography>
            </Box>

            <Box
              sx={{ display: "flex", alignItems: "center", gap: 0.75, mt: 1.5 }}
            >
              <Box
                component="span"
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  backgroundColor:
                    averageWaitTime <= 20 ? "#10B981" : "#F59E0B",
                }}
              />
              <Typography
                variant="caption"
                sx={{ color: "#047857", fontWeight: 600, fontSize: "0.75rem" }}
              >
                Optimum ambulancie: do 30 minút
              </Typography>
            </Box>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 2.5,
              border: "1px solid #FECDD3",
              backgroundColor: "#FFF1F2",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                mb: 1,
              }}
            >
              <Typography
                variant="caption"
                sx={{ fontWeight: 700, color: "#9F1239" }}
              >
                Dnes neprišli
              </Typography>
              <Box
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: 1.5,
                  backgroundColor: "#FEE2E2",
                  color: "#DC2626",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <PersonOffIcon sx={{ fontSize: 18 }} />
              </Box>
            </Box>

            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  fontFamily: "monospace",
                  color: "#DC2626",
                  lineHeight: 1,
                }}
              >
                {noShowCount}
              </Typography>
              <Typography
                variant="body2"
                sx={{ fontWeight: 700, color: "#9F1239" }}
              >
                {noShowCount === 1
                  ? "pacient"
                  : noShowCount >= 2 && noShowCount <= 4
                    ? "pacienti"
                    : "pacientov"}
              </Typography>
            </Box>

            <Typography
              variant="caption"
              sx={{
                color: "#BE123C",
                fontWeight: 500,
                fontSize: "0.75rem",
                mt: 1.5,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {noShowCount > 0 ? (
                <span>
                  {patients.find(
                    (p) => p.id === noShowAppointments[0]?.patient_id,
                  )?.family_name || "Neznámy pacient"}
                  {noShowAppointments.length > 1 &&
                    ` +${noShowAppointments.length - 1} ďalší`}
                </span>
              ) : (
                "100% účasť objednaných"
              )}
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 2.5,
              border: "1px solid #BFDBFE",
              backgroundColor: "#EFF6FF",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                mb: 1,
              }}
            >
              <Typography
                variant="caption"
                sx={{ fontWeight: 600, color: "#1E40AF" }}
              >
                V čakárni / Vyšetrení
              </Typography>
              <Box
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: 1.5,
                  backgroundColor: "#DBEAFE",
                  color: "#2563EB",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <PeopleIcon sx={{ fontSize: 18 }} />
              </Box>
            </Box>

            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1.5 }}>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  fontFamily: "monospace",
                  color: "#2563EB",
                  lineHeight: 1,
                }}
              >
                {waitingCount}
              </Typography>
              <Typography variant="caption" sx={{ color: "#64748B" }}>
                v čakárni
              </Typography>
              <Typography variant="caption" sx={{ color: "#CBD5E1" }}>
                |
              </Typography>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 700,
                  fontFamily: "monospace",
                  color: "#0F766E",
                  lineHeight: 1,
                }}
              >
                {inProgressCount}
              </Typography>
              <Typography variant="caption" sx={{ color: "#64748B" }}>
                u lekára
              </Typography>
            </Box>

            <Typography
              variant="caption"
              sx={{
                color: "#1D4ED8",
                fontWeight: 500,
                fontSize: "0.75rem",
                mt: 1.5,
              }}
            >
              Aktuálne prítomní v ambulancii
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 2.5,
              border: "1px solid #BBF7D0",
              backgroundColor: "#F0FDF4",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                mb: 1,
              }}
            >
              <Typography
                variant="caption"
                sx={{ fontWeight: 600, color: "#166534" }}
              >
                Dokončené vyšetrenia
              </Typography>
              <Box
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: 1.5,
                  backgroundColor: "#DCFCE7",
                  color: "#16A34A",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <CheckCircleOutlineIcon sx={{ fontSize: 18 }} />
              </Box>
            </Box>

            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  fontFamily: "monospace",
                  color: "#16A34A",
                  lineHeight: 1,
                }}
              >
                {finishedCount}
              </Typography>
              <Typography
                variant="body2"
                sx={{ fontWeight: 600, color: "#166534" }}
              >
                {finishedCount === 1 ? "pacient" : "pacientov"}
              </Typography>
            </Box>

            <Typography
              variant="caption"
              sx={{
                color: "#15803D",
                fontWeight: 500,
                fontSize: "0.75rem",
                mt: 1.5,
              }}
            >
              Celkovo dnes {totalPlanned} naplánovaných
            </Typography>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};
