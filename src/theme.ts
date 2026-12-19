// Garage Log: the Material UI theme (Honda blue #0076C0 plus a few shape and type tweaks).
import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    primary: { main: "#0076C0", dark: "#005A94", light: "#4AA8E0" },
    error: { main: "#dc2626" },
    warning: { main: "#b45309" },
    success: { main: "#15803d" },
    background: { default: "#f1f5f9", paper: "#ffffff" },
    text: { primary: "#0f172a", secondary: "#64748b" },
    divider: "#e2e8f0",
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
    h1: { fontSize: "1.9rem", fontWeight: 800, letterSpacing: "-0.01em" },
    h2: { fontSize: "1.15rem", fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiCard: { defaultProps: { variant: "outlined" } },
    MuiTextField: { defaultProps: { size: "small", fullWidth: true } },
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 700, fontSize: "0.75rem", letterSpacing: "0.04em", textTransform: "uppercase", color: "#64748b" },
      },
    },
  },
});
