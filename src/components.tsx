// Garage Log: pieces shared by several pages (layout, route guard, tables, dialogs, form helpers).
import { useEffect, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { Link as RouterLink, Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Toolbar,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import BuildIcon from "@mui/icons-material/Build";
import MenuIcon from "@mui/icons-material/Menu";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import { subscribeSlow } from "./api";
import { useAuth } from "./auth";
import type { Car, Status } from "./types";

// ------------------------------------------------------------------ layout
// Shown when a request is slow, which usually means the free server is waking up.
function SlowBanner() {
  const [slow, setSlow] = useState(false);
  useEffect(() => subscribeSlow(setSlow), []);
  return (
    <Collapse in={slow}>
      <Alert severity="warning" variant="filled" sx={{ borderRadius: 0, justifyContent: "center" }}>
        Waking up the server… The free host sleeps after 15 minutes of inactivity, so the first request can take up to
        a minute.
      </Alert>
    </Collapse>
  );
}

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/cars", label: "My Cars", end: false },
  { to: "/records", label: "Service History", end: false },
  { to: "/report", label: "Reports", end: false },
];

// Top bar on wide screens, hamburger menu on phones.
export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down("md"));
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    setMenuOpen(false);
    await logout();
    navigate("/login");
  }

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <SlowBanner />
      <AppBar position="sticky" elevation={0} sx={{ bgcolor: "#0f172a" }}>
        <Toolbar sx={{ maxWidth: 1080, width: "100%", mx: "auto", gap: 1 }}>
          <Box
            component={RouterLink}
            to="/"
            sx={{ display: "flex", alignItems: "center", gap: 1, color: "inherit", textDecoration: "none", mr: "auto" }}
          >
            <BuildIcon sx={{ color: "primary.light" }} />
            <Typography variant="h6" component="span" sx={{ fontWeight: 800 }}>
              Garage Log
            </Typography>
          </Box>

          {user && compact && (
            <IconButton color="inherit" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
              <MenuIcon />
            </IconButton>
          )}
          {user && !compact && (
            <>
              {NAV_ITEMS.map((item) => (
                <Button
                  key={item.to}
                  color="inherit"
                  component={NavLink}
                  to={item.to}
                  end={item.end}
                  sx={{ opacity: 0.85, "&.active": { bgcolor: "rgba(255,255,255,0.14)", opacity: 1 } }}
                >
                  {item.label}
                </Button>
              ))}
              <Button color="inherit" variant="outlined" onClick={handleLogout} sx={{ ml: 1, borderColor: "rgba(255,255,255,0.35)" }}>
                Log out
              </Button>
            </>
          )}
          {!user && (
            <>
              <Button color="inherit" component={NavLink} to="/login" sx={{ "&.active": { bgcolor: "rgba(255,255,255,0.14)" } }}>
                Log in
              </Button>
              <Button color="inherit" component={NavLink} to="/signup" sx={{ "&.active": { bgcolor: "rgba(255,255,255,0.14)" } }}>
                Sign up
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>

      <Drawer anchor="right" open={menuOpen} onClose={() => setMenuOpen(false)}>
        <List sx={{ width: 240, pt: 2 }}>
          {NAV_ITEMS.map((item) => (
            <ListItemButton
              key={item.to}
              component={NavLink}
              to={item.to}
              end={item.end}
              onClick={() => setMenuOpen(false)}
              sx={{ "&.active": { bgcolor: "action.selected", fontWeight: 700 } }}
            >
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
          <ListItemButton onClick={handleLogout}>
            <ListItemText primary="Log out" />
          </ListItemButton>
        </List>
      </Drawer>

      <Container maxWidth="md" component="main" sx={{ py: 3, flex: 1, maxWidth: 1080 }}>
        <Outlet />
      </Container>
      <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 3 }}>
        Garage Log
      </Typography>
    </Box>
  );
}

// Pages inside this route need a logged-in user; everyone else goes to the login page.
export function RequireAuth() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

// Title, optional subtitle, and buttons on the right (stacked on phones).
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={2}
      sx={{ mb: 3, justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" } }}
    >
      <Box>
        <Typography variant="h1" component="h1">
          {title}
        </Typography>
        {subtitle && (
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && (
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
          {actions}
        </Stack>
      )}
    </Stack>
  );
}

// ------------------------------------------------------------- small pieces
export function Loading() {
  return (
    <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
      <CircularProgress aria-label="Loading" />
    </Box>
  );
}

export function ErrorBox({ messages }: { messages: string[] | null }) {
  if (!messages || messages.length === 0) return null;
  return (
    <Alert severity="error" sx={{ mb: 2 }}>
      {messages.map((message) => (
        <div key={message}>{message}</div>
      ))}
    </Alert>
  );
}

const STATUS_COLORS: Record<Status, "error" | "warning" | "success" | "default"> = {
  overdue: "error",
  soon: "warning",
  ok: "success",
  no_history: "default",
};

export function StatusChip({ status, label }: { status: Status; label: string }) {
  return <Chip size="small" label={label} color={STATUS_COLORS[status]} variant={status === "no_history" ? "outlined" : "filled"} />;
}

// A car's photo, or a letter tile if it has none.
export function CarPhoto({ car, height = 200 }: { car: Car; height?: number }) {
  if (car.image) {
    return (
      <Box component="img" src={car.image} alt={car.display_name} sx={{ width: "100%", height, objectFit: "cover", borderRadius: 2, display: "block" }} />
    );
  }
  return (
    <Box
      sx={{
        height,
        borderRadius: 2,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "rgba(255,255,255,0.9)",
        fontSize: "3.5rem",
        fontWeight: 800,
        background: "linear-gradient(135deg, #0f172a, #334155)",
      }}
    >
      {car.make.charAt(0).toUpperCase()}
    </Box>
  );
}

// ------------------------------------------------------------------- tables
export interface Column<T> {
  header: string; // an empty header (like an actions column) is shown without a label on phones
  render: (row: T) => ReactNode;
}

// A table on wide screens; on phones each row becomes a small card, so nothing is squeezed or cut off.
export function DataTable<T>({ rows, columns, getKey }: { rows: T[]; columns: Column<T>[]; getKey: (row: T) => string | number }) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down("sm"));

  if (phone) {
    return (
      <Stack spacing={1.5}>
        {rows.map((row) => (
          <Paper key={getKey(row)} variant="outlined" sx={{ p: 1.5 }}>
            {columns.map((col, index) => (
              <Box key={index} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, py: 0.5 }}>
                {col.header && (
                  <Typography variant="caption" color="text.secondary" sx={{ textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    {col.header}
                  </Typography>
                )}
                <Box sx={{ textAlign: "right", ml: col.header ? 0 : "auto" }}>{col.render(row)}</Box>
              </Box>
            ))}
          </Paper>
        ))}
      </Stack>
    );
  }

  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            {columns.map((col, index) => (
              <TableCell key={index}>{col.header}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={getKey(row)} hover>
              {columns.map((col, index) => (
                <TableCell key={index}>{col.render(row)}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

// ------------------------------------------------------------------ dialogs
// Replaces the browser's confirm() popup.
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog open={open} onClose={onCancel}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText>{message}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button color="error" variant="contained" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ------------------------------------------------------------- form helpers
// A dropdown that uses the phone's own picker (native) and still validates "required".
export function SelectField({
  name,
  label,
  value,
  onChange,
  options,
  placeholder,
  required,
}: {
  name: string;
  label: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  options: { value: string | number; label: string }[];
  placeholder: string;
  required?: boolean;
}) {
  return (
    <TextField
      select
      name={name}
      label={label}
      value={value}
      onChange={onChange}
      required={required}
      slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </TextField>
  );
}

// A button that opens the file picker and shows the chosen file's name.
export function FileField({ label, file, onChange, hint }: { label: string; file: File | null; onChange: (file: File | null) => void; hint?: string }) {
  return (
    <Box>
      <Button component="label" variant="outlined" startIcon={<UploadFileIcon />}>
        {file ? file.name : label}
        <input hidden type="file" accept="image/*" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
      </Button>
      {hint && (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
          {hint}
        </Typography>
      )}
    </Box>
  );
}
