// Garage Log: all of the owner's cars as cards.
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Card, CardActionArea, CardContent, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { AppLink } from "../AppLink";
import { CarPhoto, ErrorBox, Loading, PageHeader } from "../components";
import { miles } from "../format";
import type { Car } from "../types";
import { useFetch } from "../useFetch";

export default function CarsPage() {
  const { data: cars, error, loading } = useFetch<Car[]>("/cars/");

  return (
    <>
      <PageHeader
        title="My Cars"
        subtitle="Everything in your garage, in one place."
        actions={
          <Button variant="contained" startIcon={<AddIcon />} component={RouterLink} to="/cars/new">
            Add car
          </Button>
        }
      />
      <ErrorBox messages={error} />
      {loading && !cars && <Loading />}
      {cars && cars.length === 0 && (
        <Typography color="text.secondary">
          No cars yet. <AppLink to="/cars/new">Add your first car.</AppLink>
        </Typography>
      )}
      {cars && cars.length > 0 && (
        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(3, 1fr)" } }}>
          {cars.map((car) => (
            <Card key={car.id}>
              <CardActionArea component={RouterLink} to={`/cars/${car.id}`} sx={{ p: 2 }}>
                <CarPhoto car={car} height={170} />
                <CardContent sx={{ px: 0, pb: 0 }}>
                  <Typography variant="h2" sx={{ mb: 0.5 }}>
                    {car.display_name}
                  </Typography>
                  <Typography color="text.secondary">{miles(car.current_mileage)}</Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Box>
      )}
    </>
  );
}
