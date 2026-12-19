// @vitest-environment jsdom
// Garage Log: renders every page with a fake API to make sure none of them crash,
// and checks the main things a visitor should see. No server needed: `npx vitest run`.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "@mui/material/styles";
import App from "./App";
import { AuthProvider } from "./auth";
import { theme } from "./theme";

const car = { id: 1, make: "Honda", model: "Civic", year: 2025, nickname: "Si", current_mileage: 19643, image: null, display_name: "2025 Honda Civic (Si)" };
const status = { status: "overdue", label: "Overdue", due_miles: 19296, due_date: "2027-04-03", last_date: "2026-10-03", last_mileage: 14796 };
const reminder = { id: 7, car: 1, car_name: car.display_name, service_type: 3, service_type_name: "Oil change", interval_miles: 5000, interval_months: 6, is_active: true, status_info: status };
const record = { id: 9, car: 1, car_name: car.display_name, service_type: 3, service_type_name: "Oil change", date: "2026-10-03", mileage: 14796, cost: 30, shop_name: "Home", notes: "", receipt_image: null };
const types = [{ id: 3, name: "Oil change", category: "engine", category_label: "Engine", default_interval_miles: 5000, default_interval_months: 6 }];

const routes: Record<string, unknown> = {
  "/dashboard/": { stats: { cars: 1, records: 1, spent: 30, overdue: 1 }, reminders: [reminder], cars: [car], recent_records: [record] },
  "/cars/": [car],
  "/cars/1/": { ...car, total_spent: 30, reminders: [reminder], recent_records: [record] },
  "/records/": { count: 25, next: null, previous: null, results: [record], total_cost: 750 },
  "/records/9/": record,
  "/reminders/7/": reminder,
  "/service-types/": types,
  "/report/": {
    has_data: true,
    by_category: [{ category: "engine", label: "Engine", total: 30 }],
    by_month: [{ month: "2026-10", label: "Oct 2026", total: 30 }],
    per_car: [{ car_id: 1, car_name: car.display_name, total: 30, miles: 0, cost_per_mile: null }],
  },
};

function show(path: string, loggedIn = true) {
  if (loggedIn) {
    localStorage.setItem("garage-log-token", "t");
    localStorage.setItem("garage-log-user", JSON.stringify({ id: 1, username: "alen", firstName: "Alen" }));
  }
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const path = new URL(url).pathname.replace(/^.*\/api/, "");
      const body = routes[path];
      return new Response(JSON.stringify(body ?? {}), { status: body === undefined ? 404 : 200, headers: { "Content-Type": "application/json" } });
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("pages render with API data", () => {
  it("dashboard: welcome, stats, overdue reminder with a Log it button", async () => {
    show("/");
    expect(await screen.findByText("Welcome back, Alen")).toBeTruthy();
    expect(await screen.findByText("Maintenance status")).toBeTruthy();
    expect((await screen.findAllByText("Overdue")).length).toBeGreaterThan(0);
    expect(await screen.findByText("Log it")).toBeTruthy();
    expect(screen.getByText("$30.00")).toBeTruthy();
  });

  it("cars list and car detail", async () => {
    show("/cars");
    expect(await screen.findByText("2025 Honda Civic (Si)")).toBeTruthy();
    cleanup();
    show("/cars/1");
    expect(await screen.findByText("Recent services")).toBeTruthy();
    expect(screen.getByText("Update mileage")).toBeTruthy();
    expect(screen.getByText("Reminders")).toBeTruthy();
  });

  it("service history: filters, count, total and pagination", async () => {
    show("/records");
    expect(await screen.findByText("25 records")).toBeTruthy();
    expect(screen.getByText("Total: $750.00")).toBeTruthy();
    expect(screen.getByLabelText("Go to page 3")).toBeTruthy(); // 25 records at 10 per page
    expect(screen.getByText("Search and filters")).toBeTruthy();
  });

  it("record detail, record form, reminder form, car form", async () => {
    show("/records/9");
    expect(await screen.findByText("Home")).toBeTruthy();
    cleanup();
    show("/records/new?car=1&service_type=3");
    expect(await screen.findByText("Log a service")).toBeTruthy();
    cleanup();
    show("/reminders/7/edit");
    expect(await screen.findByText("Edit reminder")).toBeTruthy();
    cleanup();
    show("/cars/new");
    expect(await screen.findByText("Add a car")).toBeTruthy();
  });

  it("reports page loads (charts are lazy-loaded)", async () => {
    show("/report");
    expect(await screen.findByRole("heading", { name: "Cost per mile" }, { timeout: 25000 })).toBeTruthy();
    expect(screen.getByText("Spending by category")).toBeTruthy();
    expect(screen.getByText("Spending by month")).toBeTruthy();
  }, 30000); // the charts library is big, so the first load in the test environment is slow
});

describe("accounts", () => {
  it("sends logged-out visitors to the login page", async () => {
    show("/cars", false);
    expect(await screen.findByRole("button", { name: "Log in" })).toBeTruthy();
    await waitFor(() => expect(screen.queryByText("My Cars")).toBeNull());
  });

  it("signup form has all fields", async () => {
    show("/signup", false);
    expect(await screen.findByRole("button", { name: "Create account" })).toBeTruthy();
    expect(screen.getByLabelText(/First name/)).toBeTruthy();
    expect(screen.getByLabelText(/Email/)).toBeTruthy();
  });
});
