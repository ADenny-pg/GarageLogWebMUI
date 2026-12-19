// Garage Log: a Material UI link that navigates inside the app (no full page reload).
import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Link as MuiLink } from "@mui/material";

export function AppLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <MuiLink component={RouterLink} to={to} underline="hover">
      {children}
    </MuiLink>
  );
}
