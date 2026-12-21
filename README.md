# Garage Log

A car maintenance tracker. Add your cars, log services, and set reminders by mileage or time. The dashboard shows what's overdue, due soon, or on track, and the reports show where the money goes.

**Live demo:** https://garage-log-web-mui.vercel.app/

> The API runs on a free host that sleeps after 15 minutes of inactivity, so the first request can take 30 seconds or more. The app shows a "waking up the server" banner while it loads.

![Dashboard](docs/dashboard.jpg)

| Cars | Service history | Reports |
| --- | --- | --- |
| ![Cars](docs/cars.jpg) | ![Service history](docs/history.jpg) | ![Reports](docs/reports.jpg) |

## Features

- **Accounts:** sign up and log in with token authentication. Every user sees only their own data.
- **Cars:** add, edit, and delete cars with photos. Update a car's mileage at any time (it can't go backwards).
- **Service records:** log services with date, mileage, cost, shop, notes, and a receipt photo. Logging a service with a higher mileage updates the car's odometer.
- **Reminders:** "oil change every 5,000 miles or 6 months". Each reminder is computed as *Overdue*, *Due soon* (within 500 miles or 30 days), *OK*, or *No history* from the car's last matching service.
- **Dashboard:** totals, reminders sorted by urgency, and a one-tap "Log it" shortcut on anything that needs attention.
- **Service history:** search by shop or notes, filter by car, service type, date range, and cost range, with pagination and a total for the filtered results.
- **Reports:** spending by category and by month, and cost per mile for each car.
- **Responsive:** a menu drawer and card-style rows on phones, full tables on larger screens.

## Architecture

```mermaid
flowchart LR
  A["React + Material UI<br/>Vercel"] -- "HTTPS + token" --> B["Django REST API<br/>Render"]
  B --> C[("PostgreSQL<br/>Neon")]
  B --> D["Photos and receipts<br/>Cloudinary"]
```

| Layer | Tech |
| --- | --- |
| Front end | React, TypeScript, Vite, Material UI, React Router, Recharts |
| API | Django, Django REST Framework (token auth), WhiteNoise, Gunicorn |
| Data | PostgreSQL on Neon (SQLite when running locally) |
| Files | Cloudinary (the host's disk is wiped on every deploy) |
| Hosting | Vercel (front end), Render (API) |

**Repositories**

- Front end (this repo)
- API: https://github.com/ADenny-pg/GarageLog

## Design decisions

- **Per-user data isolation.** Every API query is filtered to the logged-in owner, and the car dropdowns only accept the user's own cars, so one account can't read or change another's data.
- **Five related models.** `Owner`, `Car`, `ServiceType`, `ServiceRecord`, and `Reminder`. `ServiceRecord` uses `PROTECT` on its service type so service history can't be lost by accident.
- **Reminder logic on the server.** The API finds the last service of each type, adds the interval, and compares it with the car's current mileage and today's date. The front end only displays the result.
- **Aggregations in the database.** Spending totals use `Sum`, `annotate`, and `TruncMonth`, so the report endpoint returns ready-to-chart numbers.
- **One API client.** All requests go through `src/api.ts`, which adds the token, sends JSON or file uploads, turns validation errors into readable messages, signs the user out on a rejected token, and shows the cold-start banner.

## API overview

All endpoints are under `/project/api/` and need the header `Authorization: Token <key>`, except signup and login.

| Endpoint | Purpose |
| --- | --- |
| `POST signup/`, `POST login/`, `POST logout/`, `GET me/` | accounts and tokens |
| `cars/` (and `POST cars/<id>/mileage/`) | cars, with photo upload |
| `records/` | service records; filters `q`, `car`, `service_type`, `date_from`, `date_to`, `min_cost`, `max_cost`, `page` |
| `reminders/` | reminders with computed status |
| `GET service-types/` | maintenance types |
| `GET dashboard/`, `GET report/` | home page data and chart data |

## Run it locally

**API** (Python 3.12 or newer):

```bash
git clone https://github.com/ADenny-pg/GarageLog.git
cd GarageLog
python -m venv venv && source venv/bin/activate     # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_service_types
python manage.py runserver
```

**Front end:**

```bash
npm install
cp .env.example .env        # points at http://localhost:8000/project/api
npm run dev                 # http://localhost:5173
```

## Environment variables

- **Front end:** only `VITE_API_URL`, the address of the API. It is public by design (everything in a browser bundle is), so `.env.production` is committed and contains no secrets.
- **API:** `SECRET_KEY`, `DATABASE_URL`, `CLOUDINARY_URL`, and `CORS_ALLOWED_ORIGINS` are set only in Render's dashboard and never committed. With none of them set, the API falls back to SQLite and local files for development.

## Tests

```bash
npm test
```

- Page-render tests load every screen with a fake API and check the main content.
- API-client integration tests (run against a local API) cover signup, uploads, filtering, pagination, validation errors, and sign-out on a rejected token:

  ```bash
  VITE_API_URL=http://localhost:8000/project/api npm run test:api
  ```

## Deployment

- **Front end:** import the repo into Vercel with the Vite preset. `vercel.json` makes page refreshes work for client-side routes.
- **API:** a Render web service built with `build.sh` (installs packages, collects static files, migrates, seeds the service types). Neon provides PostgreSQL and Cloudinary stores uploads. Add the Vercel address to `CORS_ALLOWED_ORIGINS`, or the browser will block requests.

## Ideas for next

- A shared demo account that resets itself
- Email or push notifications for overdue maintenance
- Importing service history from a CSV
- Custom service types added from the app
