import { DEMO_MODE, getSupabase } from "./supabase";
import type { AdminBarber, AdminService, Appointment, AppointmentStatus, Barber, DayHours, Service } from "./types";
import { SHOP } from "./config";

// ---------- Datos de ejemplo (solo cuando Supabase no está configurado) ----------
let demoServices: AdminService[] = [
  { id: 1, name: "Corte clásico", description: "Corte a tijera o máquina con acabado a navaja", duration_min: 30, price: 10, image_url: null, active: true, sort: 1 },
  { id: 2, name: "Fade / Degradado", description: "Degradado preciso con diseño a elección", duration_min: 45, price: 12, image_url: null, active: true, sort: 2 },
  { id: 3, name: "Barba", description: "Perfilado, toalla caliente y aceite", duration_min: 30, price: 8, image_url: null, active: true, sort: 3 },
  { id: 4, name: "Corte + Barba", description: "El combo completo del mago", duration_min: 60, price: 18, image_url: null, active: true, sort: 4 },
];
let demoHours: DayHours[] = [0, 1, 2, 3, 4, 5, 6].map((d) => ({
  weekday: d, open: d === 0 ? null : "09:00", close: d === 0 ? null : d === 5 ? "20:00" : d === 6 ? "18:00" : "19:00",
}));
let demoBarbers: AdminBarber[] = [
  { id: 1, name: "Barbero 1", bio: "Especialista en fades", photo_url: null, active: true, sort: 1 },
];
const demoAppointments: Appointment[] = [];

function demoSlots(day: string, durationMin: number): string[] {
  // Horario de ejemplo en hora de Panamá (UTC-5), cada 30 min
  const h = demoHours[new Date(`${day}T12:00:00Z`).getUTCDay()];
  if (!h.open || !h.close) return [];
  const base = new Date(`${day}T${h.open}:00-05:00`);
  const end = new Date(`${day}T${h.close}:00-05:00`).getTime();
  const out: string[] = [];
  for (let t = base.getTime(); t + durationMin * 60000 <= end; t += 30 * 60000) {
    if (t > Date.now() + 3600000) out.push(new Date(t).toISOString());
  }
  return out;
}

// ---------- API ----------
export async function listServices(): Promise<Service[]> {
  if (DEMO_MODE) return demoServices.filter((s) => s.active);
  const { data, error } = await getSupabase()
    .from("services").select("id,name,description,duration_min,price,image_url").eq("active", true).order("sort");
  if (error) throw error;
  return data as Service[];
}

export async function listBarbers(): Promise<Barber[]> {
  if (DEMO_MODE) return demoBarbers.filter((b) => b.active);
  const { data, error } = await getSupabase()
    .from("barbers").select("id,name,bio,photo_url").eq("active", true).order("sort");
  if (error) throw error;
  return data as Barber[];
}

export async function getAvailableSlots(barberId: number, service: Service, day: string): Promise<string[]> {
  if (DEMO_MODE) {
    return demoSlots(day, service.duration_min).filter(
      (s) => !demoAppointments.some((a) => a.starts_at === s && a.status !== "cancelada"),
    );
  }
  const { data, error } = await getSupabase().rpc("get_available_slots", {
    p_barber_id: barberId, p_service_id: service.id, p_day: day,
  });
  if (error) throw error;
  return (data as string[]).map((s) => new Date(s).toISOString());
}

export async function bookAppointment(input: {
  service: Service; barber: Barber; startsAt: string; name: string; phone: string; notes?: string;
}): Promise<number> {
  if (DEMO_MODE) {
    const id = demoAppointments.length + 1;
    demoAppointments.push({
      id, customer_name: input.name, customer_phone: input.phone, notes: input.notes ?? null,
      starts_at: input.startsAt,
      ends_at: new Date(new Date(input.startsAt).getTime() + input.service.duration_min * 60000).toISOString(),
      status: "pendiente", service: { name: input.service.name, price: input.service.price, duration_min: input.service.duration_min }, barber: { name: input.barber.name },
    });
    return id;
  }
  const { data, error } = await getSupabase().rpc("book_appointment", {
    p_service_id: input.service.id, p_barber_id: input.barber.id, p_starts_at: input.startsAt,
    p_name: input.name, p_phone: input.phone, p_notes: input.notes ?? null,
  });
  if (error) throw new Error(error.message);
  return data as number;
}

// ---------- Admin ----------
export async function listAppointments(fromIso: string, toIso: string): Promise<Appointment[]> {
  if (DEMO_MODE) {
    return demoAppointments.filter((a) => a.starts_at >= fromIso && a.starts_at < toIso)
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  }
  const { data, error } = await getSupabase()
    .from("appointments")
    .select("id,customer_name,customer_phone,notes,starts_at,ends_at,status,service:services(name,price,duration_min),barber:barbers(name)")
    .gte("starts_at", fromIso).lt("starts_at", toIso).order("starts_at");
  if (error) throw error;
  return data as unknown as Appointment[];
}

export async function setAppointmentStatus(id: number, status: AppointmentStatus) {
  if (DEMO_MODE) {
    const a = demoAppointments.find((x) => x.id === id);
    if (a) a.status = status;
    return;
  }
  const { error } = await getSupabase().from("appointments").update({ status }).eq("id", id);
  if (error) throw error;
}

// ---------- Admin: servicios ----------
export async function listAllServices(): Promise<AdminService[]> {
  if (DEMO_MODE) return [...demoServices].sort((a, b) => a.sort - b.sort);
  const { data, error } = await getSupabase()
    .from("services").select("id,name,description,duration_min,price,image_url,active,sort").order("sort").order("id");
  if (error) throw error;
  return data as AdminService[];
}

export type ServiceInput = Omit<AdminService, "id"> & { id?: number };

export async function saveService(input: ServiceInput): Promise<void> {
  if (DEMO_MODE) {
    if (input.id) demoServices = demoServices.map((s) => (s.id === input.id ? { ...s, ...input, id: s.id } : s));
    else demoServices.push({ ...input, id: Math.max(0, ...demoServices.map((s) => s.id)) + 1 });
    return;
  }
  const { id, ...row } = input;
  const q = id
    ? getSupabase().from("services").update(row).eq("id", id)
    : getSupabase().from("services").insert(row);
  const { error } = await q;
  if (error) throw new Error(error.message);
}

export async function uploadServiceImage(file: File, folder = ""): Promise<string> {
  if (DEMO_MODE) return URL.createObjectURL(file);
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `${folder ? folder + "/" : ""}${crypto.randomUUID()}.${ext}`;
  const sb = getSupabase();
  const { error } = await sb.storage.from("servicios").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return sb.storage.from("servicios").getPublicUrl(path).data.publicUrl;
}

// ---------- Admin: barberos ----------
export async function listAllBarbers(): Promise<AdminBarber[]> {
  if (DEMO_MODE) return [...demoBarbers].sort((a, b) => a.sort - b.sort);
  const { data, error } = await getSupabase()
    .from("barbers").select("id,name,bio,photo_url,active,sort").order("sort").order("id");
  if (error) throw error;
  return data as AdminBarber[];
}

export type BarberInput = Omit<AdminBarber, "id"> & { id?: number };

export async function saveBarber(input: BarberInput): Promise<void> {
  if (DEMO_MODE) {
    if (input.id) demoBarbers = demoBarbers.map((b) => (b.id === input.id ? { ...b, ...input, id: b.id } : b));
    else demoBarbers.push({ ...input, id: Math.max(0, ...demoBarbers.map((b) => b.id)) + 1 });
    return;
  }
  const { id, ...row } = input;
  const q = id
    ? getSupabase().from("barbers").update(row).eq("id", id)
    : getSupabase().from("barbers").insert(row);
  const { error } = await q;
  if (error) throw new Error(error.message);
}

// ---------- Admin: horario ----------
export async function getWorkingHours(): Promise<DayHours[]> {
  if (DEMO_MODE) return demoHours.map((h) => ({ ...h }));
  const { data, error } = await getSupabase().from("working_hours").select("weekday,open_time,close_time");
  if (error) throw error;
  const rows = data as { weekday: number; open_time: string; close_time: string }[];
  return [0, 1, 2, 3, 4, 5, 6].map((d) => {
    const r = rows.find((x) => x.weekday === d);
    return { weekday: d, open: r ? r.open_time.slice(0, 5) : null, close: r ? r.close_time.slice(0, 5) : null };
  });
}

export async function saveWorkingHours(days: DayHours[]): Promise<void> {
  for (const d of days) {
    if (d.open && d.close && d.close <= d.open) throw new Error("La hora de cierre debe ser después de la apertura");
  }
  if (DEMO_MODE) { demoHours = days.map((d) => ({ ...d })); return; }
  const sb = getSupabase();
  const open = days.filter((d) => d.open && d.close);
  const closed = days.filter((d) => !d.open || !d.close).map((d) => d.weekday);
  if (open.length) {
    const { error } = await sb.from("working_hours").upsert(
      open.map((d) => ({ weekday: d.weekday, open_time: d.open, close_time: d.close })), { onConflict: "weekday" });
    if (error) throw new Error(error.message);
  }
  if (closed.length) {
    const { error } = await sb.from("working_hours").delete().in("weekday", closed);
    if (error) throw new Error(error.message);
  }
}

export function whatsappLink(phone: string, text: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.length <= 8) digits = SHOP.countryCode + digits; // número local de Panamá
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const shopWhatsapp = SHOP.whatsapp;
