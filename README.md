# Garage Log (web)

React front end for Garage Log, a car maintenance tracker: cars, service records,
reminders that flag what's overdue, search and filters, and spending reports.
It talks to the Django REST API in the `garage-log-api` repo.

**Stack:** Vite, React, TypeScript, Material UI (MUI), React Router, Recharts.

## Run locally

    npm install
    cp .env.example .env        # points at http://localhost:8000/project/api
    npm run dev                 # http://localhost:5173

Start the Django API too (runserver, in the `garage-log-api` folder).
`http://localhost:5173` is already allowed by the API's default CORS setting.

## Build and deploy (Vercel)

    npm run build

On Vercel: import this repo (framework preset: Vite). `.env.production` already points at the
live API; to change it, set `VITE_API_URL` in the project's environment variables.
`vercel.json` makes page refreshes work for client-side routes.

Add your Vercel address to `CORS_ALLOWED_ORIGINS` on the API server, or the browser will block the requests.

## Tests

    npm test

- `src/pages.smoke.test.tsx` renders every page with a fake API and checks the main content.
- `src/api.integration.test.ts` checks the API client against a real running API
  (skipped unless `VITE_API_URL` is set):

      VITE_API_URL=http://localhost:8000/project/api npm run test:api

## How it fits together

- `src/theme.ts`: the Material UI theme (Honda blue).
- `src/api.ts`: one `fetch` wrapper (token header, JSON or file uploads, readable errors,
  "server is waking up" banner for the free host's cold starts).
- `src/auth.tsx`: login state; the token is kept in `localStorage`.
- `src/useFetch.ts`: loads data when a page opens and reloads after changes.
- `src/components.tsx`: layout (top bar on desktop, menu drawer on phones), `DataTable`
  (a table on wide screens, cards on phones), dialogs and form helpers.
- `src/pages/`: one file per screen.
