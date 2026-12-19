// Garage Log: small helpers for showing money, mileage and dates.
import type { StatusInfo } from "./types";

export function money(amount: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

export function miles(value: number): string {
  return `${value.toLocaleString("en-US")} mi`;
}

// "2026-10-03" -> "Oct 3, 2026" (built from parts so the time zone can't shift the day)
export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Today as YYYY-MM-DD in the user's own time zone (for date inputs).
export function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// "19,296 mi or Apr 3, 2027"
export function nextDue(info: StatusInfo): string {
  const parts: string[] = [];
  if (info.due_miles !== null) parts.push(miles(info.due_miles));
  if (info.due_date) parts.push(formatDate(info.due_date));
  return parts.length > 0 ? parts.join(" or ") : "—";
}
