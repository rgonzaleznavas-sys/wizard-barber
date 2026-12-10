import { DEMO_MODE, getSupabase } from "./supabase";
import type { Appointment, AppointmentStatus, Barber, Service } from "./types";
import { SHOP } from "./config";

// ---------- Datos de ejemplo (solo cuando Supabase no está configurado) ----------
const demoServices: Service[] = [
  { id: 1, name: "Corte clásico", description: "Corte a tijera o máquina con acabado a navaja", duration_min: 30, price: 10 },
  { id: 2, name: "Fade / Degradado", description: "Degradado preciso con diseño a elección", duration_min: 45, price: 12 },
  { id: 3, name: "Barba", description: "Perfilado, toalla caliente y aceite", duration_min: 30, price: 8 },
  { id: 4, name: "Corte + Barba", description: "El combo completo del mago", duration_min: 60, price: 18 },
];
const demoBarbers: Barber[] = [
  { id: 1, name: "Barbero 1", bio: "Especialista en fades", photo_url: null },
  { id: 2, name: "Barbero 2", bio: "Clásicos y barbas", photo_url: null },
];
const demoAppointments: Appointment[] = [];

function demoSlots(day: string, durationMin: number): string[] {
  // 9:00 a 19:00 hora de Panamá (UTC-5), cada 30 min, domingos cerrado
  if (new Date(`${day}T12:00:00Z`).getUTCDay() === 0) return [];
  const base = new Date(`${day}T09:00:00-05:00`);
  const end = new Date(`${day}T19:00:00-05:00`).getTime();
  const out: string[] = [];
  for (let t = base.getTime(); t + durationMin * 60000 <= end; t += 30 * 60000) {
    if (t > Date.now() + 3600000) out.push(new Date(t).toISOString());
  }
  return out;
}

// ---------- API ----------
export async function listServices(): Promise<Service[]> {
  if (DEMO_MODE) return demoServices;
  const { data, error } = await getSupabase()
    .from("services").select("id,name,description,duration_min,price").eq("active", true).order("sort");
  if (error) throw error;
  return data as Service[];
}

export async function listBarbers(): Promise<Barber[]> {
  if (DEMO_MODE) return demoBarbers;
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

export function whatsappLink(phone: string, text: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.length <= 8) digits = SHOP.countryCode + digits; // número local de Panamá
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const shopWhatsapp = SHOP.whatsapp;
