// Garage Log: log a service, or edit one. Links like /records/new?car=3&service_type=1
// (from the dashboard's "Log it") arrive with those fields already chosen.
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Button, Card, CardContent, Stack, TextField, Typography } from "@mui/material";
import { api, errorMessages } from "../api";
import { ErrorBox, FileField, Loading, SelectField } from "../components";
import { today } from "../format";
import type { Car, ServiceRecord, ServiceType } from "../types";
import { useFetch } from "../useFetch";

export default function RecordFormPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const { data: cars } = useFetch<Car[]>("/cars/");
  const { data: types } = useFetch<ServiceType[]>("/service-types/");
  const { data: existing, loading } = useFetch<ServiceRecord>(editing ? `/records/${id}/` : null);

  const [form, setForm] = useState({
    car: params.get("car") ?? "",
    service_type: params.get("service_type") ?? "",
    date: today(),
    mileage: "",
    cost: "",
    shop_name: "",
    notes: "",
  });
  const [receipt, setReceipt] = useState<File | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  // when editing, fill the form with the saved record
  useEffect(() => {
    if (existing) {
      setForm({
        car: String(existing.car),
        service_type: String(existing.service_type),
        date: existing.date,
        mileage: String(existing.mileage),
        cost: String(existing.cost),
        shop_name: existing.shop_name,
        notes: existing.notes,
      });
    }
  }, [existing]);

  // a new record arriving with ?car=... starts with that car's current mileage
  const prefilled = useRef(false);
  useEffect(() => {
    if (editing || prefilled.current || !cars) return;
    prefilled.current = true;
    const car = cars.find((c) => String(c.id) === form.car);
    if (car) setForm((f) => ({ ...f, mileage: String(car.current_mileage) }));
  }, [editing, cars, form.car]);

  function change(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    const next = { ...form, [name]: value };
    if (name === "car" && !editing) {
      // choosing a different car suggests that car's mileage
      const car = cars?.find((c) => String(c.id) === value);
      if (car) next.mileage = String(car.current_mileage);
    }
    setForm(next);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors([]);
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value));
    if (receipt) body.append("receipt_image", receipt);
    try {
      const saved = await api<ServiceRecord>(editing ? `/records/${id}/` : "/records/", {
        method: editing ? "PATCH" : "POST",
        body,
      });
      navigate(editing ? `/records/${saved.id}` : `/cars/${saved.car}`);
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
          {editing ? "Edit service record" : "Log a service"}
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
            onChange={change}
            placeholder="Choose a service…"
            options={(types ?? []).map((type) => ({ value: type.id, label: type.name }))}
            required
          />
          <TextField label="Date" name="date" type="date" value={form.date} onChange={change} slotProps={{ inputLabel: { shrink: true } }} required />
          <TextField label="Mileage" name="mileage" type="number" value={form.mileage} onChange={change} slotProps={{ htmlInput: { min: 0 } }} required />
          <TextField label="Cost ($)" name="cost" type="number" value={form.cost} onChange={change} slotProps={{ htmlInput: { min: 0, step: "0.01" } }} required />
          <TextField label="Shop" name="shop_name" value={form.shop_name} onChange={change} helperText="Optional." />
          <TextField label="Notes" name="notes" value={form.notes} onChange={change} multiline minRows={3} helperText="Optional." />
          <FileField
            label="Choose a receipt photo"
            file={receipt}
            onChange={setReceipt}
            hint={editing ? "Leave empty to keep the current receipt." : "Optional."}
          />
          <Stack direction="row" spacing={1}>
            <Button type="submit" variant="contained" disabled={busy}>
              {busy ? "Saving…" : editing ? "Save changes" : "Log service"}
            </Button>
            <Button component={RouterLink} to={editing ? `/records/${id}` : "/records"}>
              Cancel
            </Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
