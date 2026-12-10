export type Service = {
  id: number;
  name: string;
  description: string | null;
  duration_min: number;
  price: number;
  image_url: string | null;
};

export type AdminBarber = Barber & { active: boolean; sort: number };

export type AdminService = Service & { active: boolean; sort: number };

/** Un día de la semana (0 = domingo); open/close en formato HH:MM, null si está cerrado */
export type DayHours = { weekday: number; open: string | null; close: string | null };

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
