export type Service = {
  id: number;
  name: string;
  description: string | null;
  duration_min: number;
  price: number;
};

export type Barber = {
  id: number;
  name: string;
  bio: string | null;
  photo_url: string | null;
};

export type AppointmentStatus = "pendiente" | "confirmada" | "completada" | "cancelada";

export type Appointment = {
  id: number;
  customer_name: string;
  customer_phone: string;
  notes: string | null;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  service: { name: string; price: number; duration_min: number } | null;
  barber: { name: string } | null;
};
