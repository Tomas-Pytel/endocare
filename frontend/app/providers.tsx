"use client";

import { clinicMuiTheme } from "@/theme/muiTheme";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { ThemeProvider } from "@mui/material/styles";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AppRouterCacheProvider options={{ enableCssLayer: true }}>
      <ThemeProvider theme={clinicMuiTheme}>
        {children}
        <Toaster position="bottom-right" closeButton richColors />
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
