// Garage Log: checks that the API client talks to the real Django API correctly.
// It needs a running API, so it only runs when VITE_API_URL is set:
//   VITE_API_URL=http://localhost:8000/project/api npm run test:api
import { beforeAll, describe, expect, it } from "vitest";
import { ApiError, api, errorMessages, setToken, setUnauthorizedHandler } from "./api";
import type { AuthResponse, Car, CarDetail, Dashboard, Paginated, Report, ServiceRecord, ServiceType } from "./types";

// vitest runs in Node, which has no localStorage, so give the client a tiny stand-in
const store = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  },
});

// a valid 1x1 PNG so the server's image check passes
const PNG = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="),
  (c) => c.charCodeAt(0),
);

const live = Boolean(import.meta.env.VITE_API_URL);

describe.skipIf(!live)("Garage Log API client", () => {
  const username = `tester${Date.now()}`;
  const password = "Xk29!vlqp3x";
  let carId = 0;
  let typeId = 0;
  let recordId = 0;

  beforeAll(async () => {
    const res = await api<AuthResponse>("/signup/", {
      method: "POST",
      auth: false,
      body: { username, password, first_name: "Test", last_name: "User", email: "t@example.com" },
    });
    setToken(res.token);
    const types = await api<ServiceType[]>("/service-types/");
    typeId = types[0].id;
  });

  it("rejects a weak password with readable messages", async () => {
    const err = await api("/signup/", {
      method: "POST",
      auth: false,
      body: { username: "x" + username, password: "123", first_name: "A", last_name: "B", email: "a@b.com" },
    }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(errorMessages(err).join(" ")).toMatch(/password/i);
  });

  it("creates a car with a photo using FormData and returns an absolute image URL", async () => {
    const body = new FormData();
    body.append("make", "Honda");
    body.append("model", "Civic");
    body.append("year", "2018");
    body.append("nickname", "Daily");
    body.append("current_mileage", "62000");
    body.append("image", new File([PNG], "car.png", { type: "image/png" }));
    const car = await api<Car>("/cars/", { method: "POST", body });
    carId = car.id;
    expect(car.image).toMatch(/^https?:\/\//);
    expect(car.display_name).toContain("Civic");
  });

  it("edits a car with PATCH and keeps the photo when none is sent", async () => {
    const body = new FormData();
    body.append("nickname", "Edited");
    const car = await api<Car>(`/cars/${carId}/`, { method: "PATCH", body });
    expect(car.nickname).toBe("Edited");
    expect(car.image).not.toBeNull();
  });

  it("updates mileage, and refuses a lower reading with a readable message", async () => {
    const car = await api<Car>(`/cars/${carId}/mileage/`, { method: "POST", body: { current_mileage: 63000 } });
    expect(car.current_mileage).toBe(63000);
    const err = await api(`/cars/${carId}/mileage/`, { method: "POST", body: { current_mileage: 10 } }).catch(
      (e: unknown) => e,
    );
    expect(errorMessages(err).join(" ")).toMatch(/lower than/i);
  });

  it("logs services, bumps the car's mileage, and paginates with a filtered total", async () => {
    for (let i = 0; i < 12; i++) {
      const body = new FormData();
      body.append("car", String(carId));
      body.append("service_type", String(typeId));
      body.append("date", `2026-0${(i % 9) + 1}-15`);
      body.append("mileage", String(63000 + i * 100));
      body.append("cost", "25.50");
      body.append("shop_name", i === 0 ? "Special Shop" : "Shop");
      body.append("notes", "");
      const rec = await api<ServiceRecord>("/records/", { method: "POST", body });
      if (i === 0) recordId = rec.id;
      expect(typeof rec.cost).toBe("number");
    }
    const detail = await api<CarDetail>(`/cars/${carId}/`);
    expect(detail.current_mileage).toBe(64100);
    expect(detail.recent_records.length).toBe(10);

    const page1 = await api<Paginated<ServiceRecord>>("/records/");
    expect(page1.count).toBe(12);
    expect(page1.results.length).toBe(10);
    expect(page1.total_cost).toBeCloseTo(306);
    const page2 = await api<Paginated<ServiceRecord>>("/records/?page=2");
    expect(page2.results.length).toBe(2);

    const filtered = await api<Paginated<ServiceRecord>>(`/records/?q=special&car=${carId}&min_cost=20`);
    expect(filtered.count).toBe(1);
    expect(filtered.total_cost).toBeCloseTo(25.5);
  });

  it("creates a JSON reminder, validates it, and shows it on the dashboard and report", async () => {
    const bad = await api("/reminders/", { method: "POST", body: { car: carId, service_type: typeId } }).catch(
      (e: unknown) => e,
    );
    expect(errorMessages(bad).join(" ")).toMatch(/interval/i);

    await api("/reminders/", {
      method: "POST",
      body: { car: carId, service_type: typeId, interval_miles: 5000, interval_months: 6, is_active: true },
    });
    const dash = await api<Dashboard>("/dashboard/");
    expect(dash.stats.cars).toBe(1);
    expect(dash.reminders[0].status_info.status).toBeDefined();

    const report = await api<Report>("/report/");
    expect(report.has_data).toBe(true);
    expect(report.by_month.length).toBeGreaterThan(0);
  });

  it("edits and deletes a record (204 gives back undefined)", async () => {
    const edited = await api<ServiceRecord>(`/records/${recordId}/`, { method: "PATCH", body: { shop_name: "New" } });
    expect(edited.shop_name).toBe("New");
    expect(await api(`/records/${recordId}/`, { method: "DELETE" })).toBeUndefined();
  });

  it("calls the unauthorized handler when the token is bad", async () => {
    let called = false;
    setUnauthorizedHandler(() => {
      called = true;
    });
    setToken("not-a-real-token");
    await api("/cars/").catch(() => undefined);
    expect(called).toBe(true);
    setUnauthorizedHandler(null);
  });
});
