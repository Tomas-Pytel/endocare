import { createTheme } from "@mui/material/styles";

export const clinicMuiTheme = createTheme({
  palette: {
    primary: {
      main: "#0F766E", // Teal 700 (AIS Primary)
      light: "#14B8A6", // Teal 500
      dark: "#115E59", // Teal 800
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: "#2563EB", // Blue 600
      light: "#3B82F6", // Blue 500
      dark: "#1D4ED8", // Blue 700
      contrastText: "#FFFFFF",
    },
    error: {
      main: "#DC2626", // Red 600
      light: "#EF4444",
      dark: "#B91C1C",
      contrastText: "#FFFFFF",
    },
    warning: {
      main: "#D97706", // Amber 600
      light: "#F59E0B",
      dark: "#B45309",
      contrastText: "#FFFFFF",
    },
    info: {
      main: "#0284C7", // Sky 600
      light: "#38BDF8",
      dark: "#0369A1",
      contrastText: "#FFFFFF",
    },
    success: {
      main: "#16A34A", // Green 600
      light: "#22C55E",
      dark: "#15803D",
      contrastText: "#FFFFFF",
    },
    background: {
      default: "#F8FAFC",
      paper: "#FFFFFF",
    },
    text: {
      primary: "#1E293B", // Slate 800
      secondary: "#64748B", // Slate 500
    },
    divider: "#E2E8F0",
  },
  typography: {
    fontFamily:
      'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    button: {
      textTransform: "none",
      fontWeight: 600,
    },
    h4: {
      fontWeight: 700,
      letterSpacing: "-0.02em",
    },
    h5: {
      fontWeight: 700,
      letterSpacing: "-0.01em",
    },
    h6: {
      fontWeight: 600,
    },
    subtitle1: {
      fontWeight: 600,
    },
    subtitle2: {
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          boxShadow: "none",
          "&:hover": {
            boxShadow: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          border: "1px solid #E2E8F0",
          boxShadow: "0 1px 3px 0 rgba(0, 0, 0, 0.05)",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 10,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 6,
        },
      },
    },
  },
});
