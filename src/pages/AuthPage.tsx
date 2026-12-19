// Garage Log: log in or sign up (one form, two modes).
import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Button, Card, CardContent, Stack, TextField, Typography } from "@mui/material";
import { AppLink } from "../AppLink";
import { errorMessages } from "../api";
import { useAuth } from "../auth";
import { ErrorBox } from "../components";

export default function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const { user, login, signup } = useAuth();
  const location = useLocation();
  // if we were sent here from a protected page, go back there afterwards
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? "/";

  const [form, setForm] = useState({ username: "", password: "", first_name: "", last_name: "", email: "" });
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  function change(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors([]);
    try {
      if (mode === "login") await login(form.username, form.password);
      else await signup(form);
    } catch (err) {
      setErrors(errorMessages(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card sx={{ maxWidth: 440, mx: "auto" }}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h1" sx={{ fontSize: "1.6rem", mb: 2 }}>
          {mode === "login" ? "Log in" : "Sign up"}
        </Typography>
        <Stack component="form" spacing={2} onSubmit={handleSubmit}>
          <ErrorBox messages={errors} />
          {mode === "signup" && (
            <>
              <TextField label="First name" name="first_name" value={form.first_name} onChange={change} required />
              <TextField label="Last name" name="last_name" value={form.last_name} onChange={change} required />
              <TextField label="Email" name="email" type="email" value={form.email} onChange={change} required />
            </>
          )}
          <TextField label="Username" name="username" value={form.username} onChange={change} autoComplete="username" required />
          <TextField
            label="Password"
            name="password"
            type="password"
            value={form.password}
            onChange={change}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
          />
          <Button type="submit" variant="contained" size="large" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
          </Button>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          {mode === "login" ? (
            <>
              New here? <AppLink to="/signup">Create an account</AppLink>
            </>
          ) : (
            <>
              Already have an account? <AppLink to="/login">Log in</AppLink>
            </>
          )}
        </Typography>
      </CardContent>
    </Card>
  );
}
