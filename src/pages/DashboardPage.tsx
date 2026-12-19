// Garage Log: home page. What needs attention, plus quick links.
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Card, CardContent, List, ListItem, ListItemText, Typography } from "@mui/material";
import { AppLink } from "../AppLink";
import { useAuth } from "../auth";
import { DataTable, ErrorBox, Loading, PageHeader, StatusChip } from "../components";
import type { Column } from "../components";
import { formatDate, miles, money, nextDue } from "../format";
import type { Dashboard, Reminder } from "../types";
import { useFetch } from "../useFetch";

function StatTile({ value, label, alert }: { value: string | number; label: string; alert?: boolean }) {
  return (
    <Card sx={alert ? { bgcolor: "#fef2f2", borderColor: "#fecaca" } : undefined}>
      <CardContent>
        <Typography sx={{ fontSize: "1.8rem", fontWeight: 800, lineHeight: 1.1, color: alert ? "error.main" : "text.primary" }}>{value}</Typography>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
      </CardContent>
    </Card>
  );
}

const reminderColumns: Column<Reminder>[] = [
  { header: "Status", render: (r) => <StatusChip status={r.status_info.status} label={r.status_info.label} /> },
  { header: "Car", render: (r) => <AppLink to={`/cars/${r.car}`}>{r.car_name}</AppLink> },
  { header: "Service", render: (r) => r.service_type_name },
  {
    header: "Last done",
    render: (r) =>
      r.status_info.last_date ? `${formatDate(r.status_info.last_date)} at ${miles(r.status_info.last_mileage ?? 0)}` : "—",
  },
  { header: "Next due", render: (r) => nextDue(r.status_info) },
  {
    header: "",
    render: (r) =>
      r.status_info.status === "overdue" || r.status_info.status === "soon" ? (
        <Button size="small" variant="outlined" component={RouterLink} to={`/records/new?car=${r.car}&service_type=${r.service_type}`}>
          Log it
        </Button>
      ) : null,
  },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, error, loading } = useFetch<Dashboard>("/dashboard/");

  if (error) return <ErrorBox messages={error} />;
  if (loading && !data) return <Loading />;
  if (!data) return null;

  const { stats, reminders, cars, recent_records } = data;

  return (
    <>
      <PageHeader
        title={`Welcome back${user?.firstName ? `, ${user.firstName}` : ""}`}
        subtitle="Here is what needs attention across your garage."
        actions={
          <>
            <Button variant="contained" component={RouterLink} to="/records/new">
              Log service
            </Button>
            <Button variant="outlined" component={RouterLink} to="/cars/new">
              Add car
            </Button>
          </>
        }
      />

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" }, mb: 3 }}>
        <StatTile value={stats.cars} label="Cars" />
        <StatTile value={stats.records} label="Services logged" />
        <StatTile value={money(stats.spent)} label="Total spent" />
        <StatTile value={stats.overdue} label="Overdue" alert={stats.overdue > 0} />
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
            <Typography variant="h2">Maintenance status</Typography>
            <Button size="small" variant="outlined" component={RouterLink} to="/reminders/new">
              Add reminder
            </Button>
          </Box>
          {reminders.length > 0 ? (
            <DataTable rows={reminders} columns={reminderColumns} getKey={(r) => r.id} />
          ) : (
            <Typography color="text.secondary">No active reminders yet. Add one to see what is coming up.</Typography>
          )}
        </CardContent>
      </Card>

      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" } }}>
        <Card>
          <CardContent>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Typography variant="h2">Your cars</Typography>
              <AppLink to="/cars">View all</AppLink>
            </Box>
            {cars.length > 0 ? (
              <List disablePadding>
                {cars.map((car) => (
                  <ListItem key={car.id} divider disableGutters>
                    <ListItemText primary={<AppLink to={`/cars/${car.id}`}>{car.display_name}</AppLink>} secondary={miles(car.current_mileage)} />
                  </ListItem>
                ))}
              </List>
            ) : (
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                No cars yet. <AppLink to="/cars/new">Add your first car.</AppLink>
              </Typography>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Typography variant="h2">Recent services</Typography>
              <AppLink to="/records">View all</AppLink>
            </Box>
            {recent_records.length > 0 ? (
              <List disablePadding>
                {recent_records.map((rec) => (
                  <ListItem key={rec.id} divider disableGutters>
                    <ListItemText
                      primary={<AppLink to={`/records/${rec.id}`}>{rec.service_type_name}</AppLink>}
                      secondary={`${rec.car_name} · ${formatDate(rec.date)} · ${money(rec.cost)}`}
                    />
                  </ListItem>
                ))}
              </List>
            ) : (
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                No services logged yet.
              </Typography>
            )}
          </CardContent>
        </Card>
      </Box>
    </>
  );
}
