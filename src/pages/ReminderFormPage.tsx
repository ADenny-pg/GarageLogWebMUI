// Garage Log: add or edit a reminder ("oil change every 5,000 miles or 6 months").
import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Button, Card, CardContent, FormControlLabel, Stack, Switch, TextField, Typography } from "@mui/material";
import { api, errorMessages } from "../api";
import { ErrorBox, Loading, SelectField } from "../components";
import type { Car, Reminder, ServiceType } from "../types";
import { useFetch } from "../useFetch";

export default function ReminderFormPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const { data: cars } = useFetch<Car[]>("/cars/");
  const { data: types } = useFetch<ServiceType[]>("/service-types/");
  const { data: existing, loading } = useFetch<Reminder>(editing ? `/reminders/${id}/` : null);

  const [form, setForm] = useState({
    car: params.get("car") ?? "",
    service_type: "",
    interval_miles: "",
    interval_months: "",
    is_active: true,
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (existing) {
      setForm({
        car: String(existing.car),
        service_type: String(existing.service_type),
        interval_miles: existing.interval_miles === null ? "" : String(existing.interval_miles),
        interval_months: existing.interval_months === null ? "" : String(existing.interval_months),
        is_active: existing.is_active,
      });
    }
  }, [existing]);

  function change(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  // picking a service suggests its usual intervals (only if the fields are still empty)
  function changeType(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const type = types?.find((t) => String(t.id) === e.target.value);
    const next = { ...form, service_type: e.target.value };
    if (type && !form.interval_miles && !form.interval_months) {
      next.interval_miles = type.default_interval_miles === null ? "" : String(type.default_interval_miles);
      next.interval_months = type.default_interval_months === null ? "" : String(type.default_interval_months);
    }
    setForm(next);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors([]);
    const body = {
      car: Number(form.car),
      service_type: Number(form.service_type),
      interval_miles: form.interval_miles === "" ? null : Number(form.interval_miles),
      interval_months: form.interval_months === "" ? null : Number(form.interval_months),
      is_active: form.is_active,
    };
    try {
      const saved = await api<Reminder>(editing ? `/reminders/${id}/` : "/reminders/", {
        method: editing ? "PATCH" : "POST",
        body,
      });
      navigate(`/cars/${saved.car}`);
    } catch (err) {
      setErrors(errorMessages(err));
      setBusy(false);
    }
  }

  if (editing && loading && !existing) return <Loading />;

  return (
    <Card sx={{ maxWidth: 560, mx: "auto" }}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h1" sx={{ fontSize: "1.6rem", mb: 2 }}>
          {editing ? "Edit reminder" : "Add a reminder"}
        </Typography>
        <Stack component="form" spacing={2} onSubmit={handleSubmit}>
          <ErrorBox messages={errors} />
          <SelectField
            name="car"
            label="Car"
            value={form.car}
            onChange={change}
            placeholder="Choose a car…"
            options={(cars ?? []).map((car) => ({ value: car.id, label: car.display_name }))}
            required
          />
          <SelectField
            name="service_type"
            label="Service"
            value={form.service_type}
            onChange={changeType}
            placeholder="Choose a service…"
            options={(types ?? []).map((type) => ({ value: type.id, label: type.name }))}
            required
          />
          <TextField
            label="Every how many miles?"
            name="interval_miles"
            type="number"
            value={form.interval_miles}
            onChange={change}
            slotProps={{ htmlInput: { min: 1 } }}
            helperText="Leave empty for a time-only reminder."
          />
          <TextField
            label="Every how many months?"
            name="interval_months"
            type="number"
            value={form.interval_months}
            onChange={change}
            slotProps={{ htmlInput: { min: 1 } }}
            helperText="Leave empty for a mileage-only reminder."
          />
          <FormControlLabel
            control={<Switch checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />}
            label="Active"
          />
          <Stack direction="row" spacing={1}>
            <Button type="submit" variant="contained" disabled={busy}>
              {busy ? "Saving…" : editing ? "Save changes" : "Add reminder"}
            </Button>
            <Button component={RouterLink} to={form.car ? `/cars/${form.car}` : "/"}>
              Cancel
            </Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
