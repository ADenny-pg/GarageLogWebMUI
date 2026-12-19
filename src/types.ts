// Garage Log: shapes of the JSON the Django API sends back.

export interface Car {
  id: number;
  make: string;
  model: string;
  year: number;
  nickname: string;
  current_mileage: number;
  image: string | null;
  display_name: string;
}

export type Status = "overdue" | "soon" | "ok" | "no_history";

export interface StatusInfo {
  status: Status;
  label: string;
  due_miles: number | null;
  due_date: string | null;
  last_date: string | null;
  last_mileage: number | null;
}

export interface Reminder {
  id: number;
  car: number;
  car_name: string;
  service_type: number;
  service_type_name: string;
  interval_miles: number | null;
  interval_months: number | null;
  is_active: boolean;
  status_info: StatusInfo;
}

export interface ServiceRecord {
  id: number;
  car: number;
  car_name: string;
  service_type: number;
  service_type_name: string;
  date: string;
  mileage: number;
  cost: number;
  shop_name: string;
  notes: string;
  receipt_image: string | null;
}

export interface ServiceType {
  id: number;
  name: string;
  category: string;
  category_label: string;
  default_interval_miles: number | null;
  default_interval_months: number | null;
}

export interface CarDetail extends Car {
  total_spent: number;
  reminders: Reminder[];
  recent_records: ServiceRecord[];
}

export interface Dashboard {
  stats: { cars: number; records: number; spent: number; overdue: number };
  reminders: Reminder[];
  cars: Car[];
  recent_records: ServiceRecord[];
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
  total_cost: number;
}

export interface Report {
  has_data: boolean;
  by_category: { category: string; label: string; total: number }[];
  by_month: { month: string; label: string; total: number }[];
  per_car: {
    car_id: number;
    car_name: string;
    total: number;
    miles: number;
    cost_per_mile: number | null;
  }[];
}

export interface AuthResponse {
  token: string;
  user: { id: number; username: string };
  owner: { id: number; first_name: string; last_name: string; email: string };
}
