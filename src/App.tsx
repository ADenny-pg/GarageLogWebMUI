// Garage Log: which page shows at which address.
import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { Card, CardContent, Typography } from "@mui/material";
import { AppLink } from "./AppLink";
import { Layout, Loading, RequireAuth } from "./components";
import AuthPage from "./pages/AuthPage";
import CarDetailPage from "./pages/CarDetailPage";
import CarFormPage from "./pages/CarFormPage";
import CarsPage from "./pages/CarsPage";
import DashboardPage from "./pages/DashboardPage";
import RecordDetailPage from "./pages/RecordDetailPage";
import RecordFormPage from "./pages/RecordFormPage";
import RecordsPage from "./pages/RecordsPage";
import ReminderFormPage from "./pages/ReminderFormPage";

// the charts library is big, so it only downloads when someone opens Reports
const ReportPage = lazy(() => import("./pages/ReportPage"));

function NotFound() {
  return (
    <Card sx={{ maxWidth: 440, mx: "auto" }}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h1" sx={{ fontSize: "1.6rem", mb: 1 }}>
          Page not found
        </Typography>
        <AppLink to="/">Back to the dashboard</AppLink>
      </CardContent>
    </Card>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="signup" element={<AuthPage mode="signup" />} />

        <Route element={<RequireAuth />}>
          <Route index element={<DashboardPage />} />
          <Route path="cars" element={<CarsPage />} />
          <Route path="cars/new" element={<CarFormPage />} />
          <Route path="cars/:id" element={<CarDetailPage />} />
          <Route path="cars/:id/edit" element={<CarFormPage />} />
          <Route path="records" element={<RecordsPage />} />
          <Route path="records/new" element={<RecordFormPage />} />
          <Route path="records/:id" element={<RecordDetailPage />} />
          <Route path="records/:id/edit" element={<RecordFormPage />} />
          <Route path="reminders/new" element={<ReminderFormPage />} />
          <Route path="reminders/:id/edit" element={<ReminderFormPage />} />
          <Route
            path="report"
            element={
              <Suspense fallback={<Loading />}>
                <ReportPage />
              </Suspense>
            }
          />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
