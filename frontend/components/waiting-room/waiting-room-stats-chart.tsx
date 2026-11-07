"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Card,
  Box,
  Typography,
  Chip,
  Tabs,
  Tab,
  IconButton,
  Stack,
  Alert,
  AlertTitle,
  Collapse,
  Tooltip as MuiTooltip,
} from "@mui/material";
import BarChartIcon from "@mui/icons-material/BarChart";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import PieChartIcon from "@mui/icons-material/PieChart";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import SpeedIcon from "@mui/icons-material/Speed";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";

import { Patient } from "@/types/patient";
import { Doctor } from "@/types/user";
import { Encounter } from "@/types/encounter";
import { Appointment } from "@/types/appointment";
import { formatTime } from "@/utils/formatters";

import { KpiCards } from "@/components/waiting-room/kpi-cards";
import { WaitTimeBarChart } from "@/components/waiting-room/wait-time-bar-chart";
import { HourlyTrendChart } from "@/components/waiting-room/hourly-trend-chart";
import { AttendanceStatusChart } from "@/components/waiting-room/attendance-status-chart";

interface WaitingRoomStatsChartProps {
  encounters: Encounter[];
  appointments: Appointment[];
  patients: Patient[];
  doctors: Doctor[];
  selectedDoctorId?: number | "all";
}

export const WaitingRoomStatsChart = ({
  encounters,
  appointments,
  patients,
  selectedDoctorId = "all",
}: WaitingRoomStatsChartProps) => {
  const [activeTab, setActiveTab] = useState<"bars" | "trend" | "status">(
    "bars",
  );
  const [isExpanded, setIsExpanded] = useState(true);
  const [nowTime, setNowTime] = useState(() => new Date());

  useEffect(() => {
    const intervalId = setInterval(() => setNowTime(new Date()), 60_000);
    return () => clearInterval(intervalId);
  }, []);

  // Filter encounters by doctor if selected
  const relevantEncounters = useMemo(() => {
    return encounters.filter((e) => {
      if (e.status === "cancelled") return false;
      if (selectedDoctorId !== "all" && e.doctor_id !== selectedDoctorId)
        return false;
      return true;
    });
  }, [encounters, selectedDoctorId]);

  // Patients who did NOT show up today
  const noShowAppointments = useMemo(() => {
    return appointments.filter(
      (a) =>
        a.status === "noshow" &&
        (selectedDoctorId === "all" || a.doctor_id === selectedDoctorId),
    );
  }, [appointments, selectedDoctorId]);

  const patientWaitStats = useMemo(() => {
    return relevantEncounters
      .map((enc) => {
        const patient = patients.find((p) => p.id === enc.patient_id);
        const arrivalTime = new Date(enc.arrived_at).getTime();

        let waitMinutes = 0;
        let isWaitingNow = false;

        if (enc.started_at) {
          const startTime = new Date(enc.started_at).getTime();
          waitMinutes = Math.max(
            1,
            Math.round((startTime - arrivalTime) / (1000 * 60)),
          );
        } else if (enc.status === "arrived") {
          waitMinutes = Math.max(
            1,
            Math.round((nowTime.getTime() - arrivalTime) / (1000 * 60)),
          );
          isWaitingNow = true;
        }

        const nameShort = patient
          ? `${patient.family_name} ${patient.given_name.charAt(0)}.`
          : `Pacient #${enc.patient_id}`;

        return {
          id: enc.id,
          name: nameShort,
          fullName: patient
            ? `${patient.family_name} ${patient.given_name}`
            : `Pacient #${enc.patient_id}`,
          arrivedTimeStr: formatTime(enc.arrived_at),
          arrivalHour: new Date(enc.arrived_at).getHours(),
          startTimeStr: enc.started_at
            ? formatTime(enc.started_at)
            : "Čaká v čakárni",
          status: enc.status,
          waitMinutes,
          isWaitingNow,
          reason: enc.reason || "Vyšetrenie",
        };
      })
      .sort((a, b) => a.waitMinutes - b.waitMinutes);
  }, [relevantEncounters, patients, nowTime]);

  const hourlyData = useMemo(() => {
    const hourlyStats = new Map<
      number,
      { totalWait: number; patientsCount: number }
    >();

    patientWaitStats.forEach(({ arrivalHour, waitMinutes }) => {
      const current = hourlyStats.get(arrivalHour);
      if (current) {
        current.totalWait += waitMinutes;
        current.patientsCount += 1;
      } else {
        hourlyStats.set(arrivalHour, {
          totalWait: waitMinutes,
          patientsCount: 1,
        });
      }
    });

    return Array.from(hourlyStats.entries())
      .sort(([hourA], [hourB]) => hourA - hourB)
      .map(([hour, stats]) => {
        const formatHour = (value: number) => String(value).padStart(2, "0");

        return {
          hour: `${formatHour(hour)}:00 – ${formatHour(hour + 1)}:00`,
          avgWait: Math.round(stats.totalWait / stats.patientsCount),
          patientsCount: stats.patientsCount,
        };
      });
  }, [patientWaitStats]);

  const averageWaitTime = useMemo(() => {
    if (patientWaitStats.length === 0) return 0;
    const sum = patientWaitStats.reduce(
      (acc, curr) => acc + curr.waitMinutes,
      0,
    );
    return Math.round(sum / patientWaitStats.length);
  }, [patientWaitStats]);

  const waitingCount = relevantEncounters.filter(
    (e) => e.status === "arrived",
  ).length;
  const inProgressCount = relevantEncounters.filter(
    (e) => e.status === "in_progress",
  ).length;
  const finishedCount = relevantEncounters.filter(
    (e) => e.status === "finished",
  ).length;
  const noShowCount = noShowAppointments.length;

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 3,
        border: "1px solid #E2E8F0",
        backgroundColor: "#FFFFFF",
        overflow: "hidden",
        boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.05)",
      }}
    >
      <Box
        sx={{
          p: 2,
          px: { xs: 2, sm: 2.5 },
          borderBottom: "1px solid #E2E8F0",
          backgroundColor: "#F8FAFC",
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          alignItems: { xs: "flex-start", sm: "center" },
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              backgroundColor: "#CCFBF1",
              color: "#0F766E",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <BarChartIcon fontSize="small" />
          </Box>
          <Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography
                variant="subtitle2"
                sx={{ fontWeight: 700, color: "#1E293B", fontSize: "0.95rem" }}
              >
                Analytika a štatistiky čakárne
              </Typography>
              <Chip
                size="small"
                icon={
                  <CalendarTodayIcon sx={{ fontSize: "0.8rem !important" }} />
                }
                label="Dnešný deň"
                sx={{
                  height: 22,
                  fontSize: "0.7rem",
                  fontWeight: 600,
                  backgroundColor: "#CCFBF1",
                  color: "#0F766E",
                  border: "1px solid rgba(15, 118, 110, 0.2)",
                }}
              />
            </Box>
            <Typography variant="caption" sx={{ color: "#64748B" }}>
              Priemerný čas zdržania, vyťaženosť ambulancie a evidencia
              pacientov, ktorí neprišli.
            </Typography>
          </Box>
        </Box>

        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: "center",
            alignSelf: { xs: "stretch", sm: "auto" },
          }}
        >
          <Box
            sx={{
              border: "1px solid #E2E8F0",
              borderRadius: 2,
              p: 0.25,
              backgroundColor: "#FFFFFF",
            }}
          >
            <Tabs
              value={activeTab}
              onChange={(_, val) => {
                setActiveTab(val);
                setIsExpanded(true);
              }}
              sx={{
                minHeight: 32,
                "& .MuiTabs-indicator": {
                  backgroundColor: "#0F766E",
                  borderRadius: 1,
                },
                "& .MuiTab-root": {
                  minHeight: 32,
                  py: 0.5,
                  px: 1.5,
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  textTransform: "none",
                  color: "#64748B",
                  borderRadius: 1.5,
                  "&.Mui-selected": {
                    color: "#0F766E",
                  },
                },
              }}
            >
              <Tab
                value="bars"
                label={
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <BarChartIcon sx={{ fontSize: 16 }} />
                    <span>Pacienti</span>
                  </Box>
                }
              />
              <Tab
                value="trend"
                label={
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <TrendingUpIcon sx={{ fontSize: 16 }} />
                    <span>Hodinový trend</span>
                  </Box>
                }
              />
              <Tab
                value="status"
                label={
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <PieChartIcon sx={{ fontSize: 16 }} />
                    <span>Dochádzka</span>
                  </Box>
                }
              />
            </Tabs>
          </Box>

          <MuiTooltip title={isExpanded ? "Zbaliť grafy" : "Rozbaliť grafy"}>
            <IconButton
              size="small"
              onClick={() => setIsExpanded(!isExpanded)}
              sx={{
                border: "1px solid #E2E8F0",
                borderRadius: 2,
                p: 0.75,
                color: "#64748B",
                backgroundColor: "#FFFFFF",
                "&:hover": { backgroundColor: "#F1F5F9", color: "#1E293B" },
              }}
            >
              {isExpanded ? (
                <ExpandLessIcon fontSize="small" />
              ) : (
                <ExpandMoreIcon fontSize="small" />
              )}
            </IconButton>
          </MuiTooltip>
        </Stack>
      </Box>

      {/* KPI Cards exactly as original */}
      <KpiCards
        averageWaitTime={averageWaitTime}
        waitingCount={waitingCount}
        inProgressCount={inProgressCount}
        finishedCount={finishedCount}
        noShowCount={noShowCount}
        patients={patients}
        noShowAppointments={noShowAppointments}
        totalPlanned={patientWaitStats.length + noShowCount}
      />

      <Collapse in={isExpanded}>
        <Box sx={{ p: 2.5, spaceY: 3 }}>
          {/* Preserved EXACT Alert structure */}
          <Alert
            severity="info"
            icon={<SpeedIcon />}
            sx={{
              mb: 2.5,
              borderRadius: 2,
              backgroundColor: "#F0FDFA",
              color: "#0F766E",
              border: "1px solid rgba(15, 118, 110, 0.25)",
              "& .MuiAlert-icon": { color: "#0F766E" },
            }}
          >
            <AlertTitle sx={{ fontWeight: 700, fontSize: "0.85rem", mb: 0.25 }}>
              Súhrn štatistík čakárne
            </AlertTitle>
            <Typography
              variant="body2"
              sx={{ fontSize: "0.8rem", color: "#134E4A" }}
            >
              Priemerná čakacia doba v čakárni je{" "}
              <strong
                style={{ textDecoration: "underline", fontFamily: "monospace" }}
              >
                {averageWaitTime} minút
              </strong>
              .{" "}
              {noShowCount > 0 ? (
                <>
                  Dnes neprišiel{" "}
                  <strong
                    style={{
                      color: "#DC2626",
                      textDecoration: "underline",
                      fontFamily: "monospace",
                    }}
                  >
                    {noShowCount} pacient
                  </strong>{" "}
                  (
                  {noShowAppointments
                    .map((a) => {
                      const p = patients.find((pat) => pat.id === a.patient_id);
                      return p
                        ? `${p.family_name} ${p.given_name}`
                        : "Neznámy pacient";
                    })
                    .join(", ")}
                  ).
                </>
              ) : (
                "Dnes neprišiel žiadny objednaný pacient."
              )}{" "}
              Cieľový čas pre optimálny manažment čakárne je ≤ 20 minút.
            </Typography>
          </Alert>

          {activeTab === "bars" && (
            <WaitTimeBarChart
              patientWaitStats={patientWaitStats}
              averageWaitTime={averageWaitTime}
            />
          )}
          {activeTab === "trend" && (
            <HourlyTrendChart
              averageWaitTime={averageWaitTime}
              hourlyData={hourlyData}
            />
          )}
          {activeTab === "status" && (
            <AttendanceStatusChart
              waitingCount={waitingCount}
              inProgressCount={inProgressCount}
              finishedCount={finishedCount}
              noShowCount={noShowCount}
              averageWaitTime={averageWaitTime}
              noShowAppointments={noShowAppointments}
              patients={patients}
            />
          )}
        </Box>
      </Collapse>
    </Card>
  );
};
