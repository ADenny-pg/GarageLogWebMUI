// Garage Log: add a car, or edit one (same form, "editing" is true when the address has an id).
import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { Button, Card, CardContent, Stack, TextField, Typography } from "@mui/material";
import { api, errorMessages } from "../api";
import { ErrorBox, FileField, Loading } from "../components";
import type { Car } from "../types";
import { useFetch } from "../useFetch";

export default function CarFormPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const navigate = useNavigate();
  const { data: existing, loading } = useFetch<Car>(editing ? `/cars/${id}/` : null);

  const [form, setForm] = useState({ make: "", model: "", year: "", nickname: "", current_mileage: "" });
  const [photo, setPhoto] = useState<File | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  // when editing, fill the form with the car's current details
  useEffect(() => {
    if (existing) {
      setForm({
        make: existing.make,
        model: existing.model,
        year: String(existing.year),
        nickname: existing.nickname,
        current_mileage: String(existing.current_mileage),
      });
    }
  }, [existing]);

  function change(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors([]);
    // FormData lets us send the photo file along with the text fields
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value));
    if (photo) body.append("image", photo);
    try {
      const saved = await api<Car>(editing ? `/cars/${id}/` : "/cars/", {
        method: editing ? "PATCH" : "POST",
        body,
      });
      navigate(`/cars/${saved.id}`);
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
          {editing ? "Edit car" : "Add a car"}
        </Typography>
        <Stack component="form" spacing={2} onSubmit={handleSubmit}>
          <ErrorBox messages={errors} />
          <TextField label="Make" name="make" value={form.make} onChange={change} required />
          <TextField label="Model" name="model" value={form.model} onChange={change} required />
          <TextField label="Year" name="year" type="number" value={form.year} onChange={change} slotProps={{ htmlInput: { min: 1900 } }} required />
          <TextField label="Nickname" name="nickname" value={form.nickname} onChange={change} helperText="Optional, like “Daily” or “Weekend car”." />
          <TextField
            label="Current mileage"
            name="current_mileage"
            type="number"
            value={form.current_mileage}
            onChange={change}
            slotProps={{ htmlInput: { min: 0 } }}
            required
          />
          <FileField
            label="Choose a photo"
            file={photo}
            onChange={setPhoto}
            hint={editing ? "Leave empty to keep the current photo." : "Optional."}
          />
          <Stack direction="row" spacing={1}>
            <Button type="submit" variant="contained" disabled={busy}>
              {busy ? "Saving…" : editing ? "Save changes" : "Add car"}
            </Button>
            <Button component={RouterLink} to={editing ? `/cars/${id}` : "/cars"}>
              Cancel
            </Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
