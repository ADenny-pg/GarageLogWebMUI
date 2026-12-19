// Garage Log: one service record.
import { useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { Box, Button, Card, CardContent, Typography } from "@mui/material";
import { AppLink } from "../AppLink";
import { api, errorMessages } from "../api";
import { ConfirmDialog, ErrorBox, Loading, PageHeader } from "../components";
import { formatDate, miles, money } from "../format";
import type { ServiceRecord } from "../types";
import { useFetch } from "../useFetch";

export default function RecordDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: record, error, loading } = useFetch<ServiceRecord>(`/records/${id}/`);
  const [actionErrors, setActionErrors] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);

  if (error) return <ErrorBox messages={error} />;
  if (loading && !record) return <Loading />;
  if (!record) return null;

  async function deleteRecord() {
    setConfirming(false);
    try {
      await api(`/records/${id}/`, { method: "DELETE" });
      navigate("/records");
    } catch (err) {
      setActionErrors(errorMessages(err));
    }
  }

  const details: [string, React.ReactNode][] = [
    ["Car", <AppLink to={`/cars/${record.car}`}>{record.car_name}</AppLink>],
    ["Date", formatDate(record.date)],
    ["Mileage", miles(record.mileage)],
    ["Cost", money(record.cost)],
    ["Shop", record.shop_name || "—"],
    ["Notes", record.notes || "—"],
  ];

  return (
    <>
      <PageHeader
        title={record.service_type_name}
        actions={
          <>
            <Button variant="outlined" component={RouterLink} to={`/records/${record.id}/edit`}>
              Edit
            </Button>
            <Button variant="outlined" color="error" onClick={() => setConfirming(true)}>
              Delete
            </Button>
          </>
        }
      />
      <ErrorBox messages={actionErrors} />
      <Card sx={{ maxWidth: 640 }}>
        <CardContent>
          <Box sx={{ display: "grid", gridTemplateColumns: "max-content 1fr", gap: "8px 24px" }}>
            {details.map(([label, value]) => (
              <Box key={label} sx={{ display: "contents" }}>
                <Typography color="text.secondary">{label}</Typography>
                <Typography component="div" sx={{ fontWeight: 500 }}>
                  {value}
                </Typography>
              </Box>
            ))}
          </Box>
          {record.receipt_image && (
            <>
              <Typography variant="h2" sx={{ mt: 3, mb: 1 }}>
                Receipt
              </Typography>
              <Box component="img" src={record.receipt_image} alt="Receipt" sx={{ maxWidth: "100%", borderRadius: 2 }} />
            </>
          )}
        </CardContent>
      </Card>
      <ConfirmDialog
        open={confirming}
        title="Delete this service record?"
        message="This can't be undone."
        onConfirm={deleteRecord}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
