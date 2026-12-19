// Garage Log: service history with search, filters and pages.
// The filters live in the address bar (?q=...&car=...), so refresh, back and shared links all work.
import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Link as RouterLink, useSearchParams } from "react-router-dom";
import { Accordion, AccordionDetails, AccordionSummary, Box, Button, Card, CardContent, Chip, Pagination, Stack, TextField, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { AppLink } from "../AppLink";
import { DataTable, ErrorBox, Loading, PageHeader, SelectField } from "../components";
import type { Column } from "../components";
import { formatDate, miles, money } from "../format";
import type { Car, Paginated, ServiceRecord, ServiceType } from "../types";
import { useFetch } from "../useFetch";

const PAGE_SIZE = 10;
const FILTER_KEYS = ["q", "car", "service_type", "date_from", "date_to", "min_cost", "max_cost"] as const;
type Filters = Record<(typeof FILTER_KEYS)[number], string>;

const columns: Column<ServiceRecord>[] = [
  { header: "Date", render: (rec) => <AppLink to={`/records/${rec.id}`}>{formatDate(rec.date)}</AppLink> },
  { header: "Car", render: (rec) => rec.car_name },
  { header: "Service", render: (rec) => rec.service_type_name },
  { header: "Mileage", render: (rec) => miles(rec.mileage) },
  { header: "Cost", render: (rec) => money(rec.cost) },
  { header: "Shop", render: (rec) => rec.shop_name || "—" },
];

function emptyFilters(): Filters {
  const empty = {} as Filters;
  FILTER_KEYS.forEach((key) => {
    empty[key] = "";
  });
  return empty;
}

export default function RecordsPage() {
  const [params, setParams] = useSearchParams();
  const { data: cars } = useFetch<Car[]>("/cars/");
  const { data: types } = useFetch<ServiceType[]>("/service-types/");

  const query = params.toString();
  const { data, error, loading } = useFetch<Paginated<ServiceRecord>>(`/records/${query ? `?${query}` : ""}`);

  // the form fields start from whatever filters are already in the address
  const [filters, setFilters] = useState<Filters>(() => {
    const start = emptyFilters();
    FILTER_KEYS.forEach((key) => {
      start[key] = params.get(key) ?? "";
    });
    return start;
  });
  const activeCount = FILTER_KEYS.filter((key) => params.get(key)).length;
  const [open, setOpen] = useState(activeCount > 0);

  function change(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  }

  function applyFilters(e: FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams();
    FILTER_KEYS.forEach((key) => {
      if (filters[key]) next.set(key, filters[key]);
    });
    setParams(next);
  }

  function clearFilters() {
    setFilters(emptyFilters());
    setParams({});
  }

  const page = Number(params.get("page") ?? "1");
  const totalPages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1;

  function goToPage(next: number) {
    const nextParams = new URLSearchParams(params);
    nextParams.set("page", String(next));
    setParams(nextParams);
  }

  const dateField = { inputLabel: { shrink: true } };

  return (
    <>
      <PageHeader
        title="Service History"
        actions={
          <Button variant="contained" startIcon={<AddIcon />} component={RouterLink} to="/records/new">
            Log service
          </Button>
        }
      />

      <Accordion expanded={open} onChange={(_, isOpen) => setOpen(isOpen)} disableGutters sx={{ mb: 3 }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography sx={{ fontWeight: 600 }}>Search and filters</Typography>
          {activeCount > 0 && <Chip size="small" color="primary" label={`${activeCount} active`} sx={{ ml: 1.5 }} />}
        </AccordionSummary>
        <AccordionDetails>
          <Box
            component="form"
            onSubmit={applyFilters}
            sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(4, 1fr)" } }}
          >
            <TextField label="Search shop or notes" name="q" value={filters.q} onChange={change} />
            <SelectField
              name="car"
              label="Car"
              value={filters.car}
              onChange={change}
              placeholder="All cars"
              options={(cars ?? []).map((car) => ({ value: car.id, label: car.display_name }))}
            />
            <SelectField
              name="service_type"
              label="Service type"
              value={filters.service_type}
              onChange={change}
              placeholder="All types"
              options={(types ?? []).map((type) => ({ value: type.id, label: type.name }))}
            />
            <TextField label="Date from" name="date_from" type="date" value={filters.date_from} onChange={change} slotProps={dateField} />
            <TextField label="Date to" name="date_to" type="date" value={filters.date_to} onChange={change} slotProps={dateField} />
            <TextField label="Min cost" name="min_cost" type="number" value={filters.min_cost} onChange={change} slotProps={{ htmlInput: { min: 0, step: "0.01" } }} />
            <TextField label="Max cost" name="max_cost" type="number" value={filters.max_cost} onChange={change} slotProps={{ htmlInput: { min: 0, step: "0.01" } }} />
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
              <Button type="submit" variant="contained">
                Filter
              </Button>
              <Button variant="outlined" onClick={clearFilters}>
                Clear
              </Button>
            </Stack>
          </Box>
        </AccordionDetails>
      </Accordion>

      <ErrorBox messages={error} />
      {loading && !data && <Loading />}
      {data && (
        <Card>
          <CardContent>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 2 }}>
              <Typography variant="h2">
                {data.count} record{data.count === 1 ? "" : "s"}
              </Typography>
              <Typography color="text.secondary">Total: {money(data.total_cost)}</Typography>
            </Box>
            {data.results.length > 0 ? (
              <DataTable rows={data.results} columns={columns} getKey={(rec) => rec.id} />
            ) : (
              <Typography color="text.secondary">No service records match.</Typography>
            )}
            {totalPages > 1 && (
              <Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
                <Pagination count={totalPages} page={page} color="primary" onChange={(_, next) => goToPage(next)} />
              </Box>
            )}
          </CardContent>
        </Card>
      )}
    </>
  );
}
