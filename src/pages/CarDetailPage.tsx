// Garage Log: one car: photo, mileage update, reminders and recent services.
import { useState } from "react";
import type { FormEvent } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { Box, Button, Card, CardContent, Stack, TextField, Typography } from "@mui/material";
import { AppLink } from "../AppLink";
import { api, errorMessages } from "../api";
import { CarPhoto, ConfirmDialog, DataTable, ErrorBox, Loading, PageHeader, StatusChip } from "../components";
import type { Column } from "../components";
import { formatDate, miles, money, nextDue } from "../format";
import type { CarDetail, Reminder, ServiceRecord } from "../types";
import { useFetch } from "../useFetch";

type Pending = { kind: "car" } | { kind: "reminder"; id: number } | null;

export default function CarDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: car, error, loading, reload } = useFetch<CarDetail>(`/cars/${id}/`);

  const [mileage, setMileage] = useState("");
  const [actionErrors, setActionErrors] = useState<string[]>([]);
  const [pending, setPending] = useState<Pending>(null); // which delete is waiting for confirmation

  if (error) return <ErrorBox messages={error} />;
  if (loading && !car) return <Loading />;
  if (!car) return null;

  async function saveMileage(e: FormEvent) {
    e.preventDefault();
    setActionErrors([]);
    try {
      await api(`/cars/${id}/mileage/`, { method: "POST", body: { current_mileage: Number(mileage) } });
      setMileage("");
      reload(); // re-load the car so reminder statuses use the new mileage
    } catch (err) {
      setActionErrors(errorMessages(err));
    }
  }

  async function confirmDelete() {
    const action = pending;
    setPending(null);
    if (!action) return;
    try {
      if (action.kind === "car") {
        await api(`/cars/${id}/`, { method: "DELETE" });
        navigate("/cars");
      } else {
        await api(`/reminders/${action.id}/`, { method: "DELETE" });
        reload();
      }
    } catch (err) {
      setActionErrors(errorMessages(err));
    }
  }

  const reminderColumns: Column<Reminder>[] = [
    { header: "Status", render: (r) => <StatusChip status={r.status_info.status} label={r.status_info.label} /> },
    { header: "Service", render: (r) => r.service_type_name },
    { header: "Next due", render: (r) => nextDue(r.status_info) },
    {
      header: "",
      render: (r) => (
        <Stack direction="row" spacing={1}>
          <Button size="small" component={RouterLink} to={`/reminders/${r.id}/edit`}>
            Edit
          </Button>
          <Button size="small" color="error" onClick={() => setPending({ kind: "reminder", id: r.id })}>
            Delete
          </Button>
        </Stack>
      ),
    },
  ];

  const recordColumns: Column<ServiceRecord>[] = [
    { header: "Date", render: (rec) => <AppLink to={`/records/${rec.id}`}>{formatDate(rec.date)}</AppLink> },
    { header: "Service", render: (rec) => rec.service_type_name },
    { header: "Mileage", render: (rec) => miles(rec.mileage) },
    { header: "Cost", render: (rec) => money(rec.cost) },
    { header: "Shop", render: (rec) => rec.shop_name || "—" },
  ];

  return (
    <>
      <PageHeader
        title={car.display_name}
        actions={
          <>
            <Button variant="contained" component={RouterLink} to={`/records/new?car=${car.id}`}>
              Log service
            </Button>
            <Button variant="outlined" component={RouterLink} to={`/cars/${car.id}/edit`}>
              Edit
            </Button>
            <Button variant="outlined" color="error" onClick={() => setPending({ kind: "car" })}>
              Delete
            </Button>
          </>
        }
      />
      <ErrorBox messages={actionErrors} />

      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, mb: 3 }}>
        <Card>
          <CardContent>
            <CarPhoto car={car} />
            <Box sx={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "6px 24px", mt: 2 }}>
              <Typography color="text.secondary">Mileage</Typography>
              <Typography sx={{ fontWeight: 600 }}>{miles(car.current_mileage)}</Typography>
              <Typography color="text.secondary">Total spent</Typography>
              <Typography sx={{ fontWeight: 600 }}>{money(car.total_spent)}</Typography>
            </Box>
            <Stack component="form" direction="row" spacing={1} sx={{ mt: 2 }} onSubmit={saveMileage}>
              <TextField
                label="Update mileage"
                type="number"
                placeholder={String(car.current_mileage)}
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
                slotProps={{ htmlInput: { min: car.current_mileage }, inputLabel: { shrink: true } }}
                required
              />
              <Button type="submit" variant="contained">
                Save
              </Button>
            </Stack>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
              <Typography variant="h2">Reminders</Typography>
              <Button size="small" variant="outlined" component={RouterLink} to={`/reminders/new?car=${car.id}`}>
                Add
              </Button>
            </Box>
            {car.reminders.length > 0 ? (
              <DataTable rows={car.reminders} columns={reminderColumns} getKey={(r) => r.id} />
            ) : (
              <Typography color="text.secondary">No reminders for this car yet.</Typography>
            )}
          </CardContent>
        </Card>
      </Box>

      <Card>
        <CardContent>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
            <Typography variant="h2">Recent services</Typography>
            <Button size="small" variant="outlined" component={RouterLink} to={`/records?car=${car.id}`}>
              See all
            </Button>
          </Box>
          {car.recent_records.length > 0 ? (
            <DataTable rows={car.recent_records} columns={recordColumns} getKey={(rec) => rec.id} />
          ) : (
            <Typography color="text.secondary">No services logged for this car yet.</Typography>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={pending !== null}
        title={pending?.kind === "car" ? "Delete this car?" : "Delete this reminder?"}
        message={
          pending?.kind === "car"
            ? "This also deletes all of its service records and reminders. It can't be undone."
            : "This can't be undone."
        }
        onConfirm={confirmDelete}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
