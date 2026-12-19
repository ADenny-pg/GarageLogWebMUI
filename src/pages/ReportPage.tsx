// Garage Log: spending reports. The server does the totals; Recharts draws them.
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { AppLink } from "../AppLink";
import { DataTable, ErrorBox, Loading, PageHeader } from "../components";
import type { Column } from "../components";
import { miles, money } from "../format";
import type { Report } from "../types";
import { useFetch } from "../useFetch";

function SpendingChart({ title, data }: { title: string; data: { label: string; total: number }[] }) {
  const theme = useTheme();
  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h2" sx={{ mb: 2 }}>
          {title}
        </Typography>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" />
            <YAxis tickFormatter={(value) => `$${value}`} width={56} />
            <Tooltip formatter={(value) => money(Number(value))} />
            <Bar dataKey="total" name="Spent" fill={theme.palette.primary.main} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

type PerCar = Report["per_car"][number];
const perCarColumns: Column<PerCar>[] = [
  { header: "Car", render: (row) => <AppLink to={`/cars/${row.car_id}`}>{row.car_name}</AppLink> },
  { header: "Total spent", render: (row) => money(row.total) },
  { header: "Miles covered", render: (row) => miles(row.miles) },
  { header: "Cost per mile", render: (row) => (row.cost_per_mile !== null ? `$${row.cost_per_mile}` : "Needs 2+ services") },
];

export default function ReportPage() {
  const { data, error, loading } = useFetch<Report>("/report/");

  return (
    <>
      <PageHeader title="Reports" />
      <ErrorBox messages={error} />
      {loading && !data && <Loading />}
      {data && !data.has_data && (
        <Typography color="text.secondary">
          Log a few services and your spending reports will show up here. <AppLink to="/records/new">Log a service.</AppLink>
        </Typography>
      )}
      {data && data.has_data && (
        <>
          <SpendingChart title="Spending by category" data={data.by_category} />
          <SpendingChart title="Spending by month" data={data.by_month} />
          <Card>
            <CardContent>
              <Typography variant="h2">Cost per mile</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Total spent divided by the miles between a car's first and last logged service.
              </Typography>
              <DataTable rows={data.per_car} columns={perCarColumns} getKey={(row) => row.car_id} />
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
