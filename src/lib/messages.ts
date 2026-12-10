import { SHOP } from "./config";
import { formatLongDate, formatPrice, formatTime } from "./datetime";

type Info = {
  id?: number;
  name: string;
  service: string;
  durationMin?: number;
  price?: number;
  barber: string;
  startsAt: string;
  notes?: string | null;
};

/** Mensaje 1: el cliente le escribe a la barbería para confirmar su reserva */
export function customerRequestMessage(i: Info) {
  const lines = [
    `🧙‍♂️✨ *¡Hola ${SHOP.name}!* ✨`,
    ``,
    `Acabo de reservar una cita desde la app y quiero confirmarla 💈`,
    ``,
    `👤 *Nombre:* ${i.name}`,
    `✂️ *Servicio:* ${i.service}${i.durationMin ? ` (${i.durationMin} min)` : ""}`,
    `💇‍♂️ *Barbero:* ${i.barber}`,
    `📅 *Fecha:* ${formatLongDate(i.startsAt)}`,
    `🕐 *Hora:* ${formatTime(i.startsAt)}`,
  ];
  if (i.price != null) lines.push(`💵 *Precio:* ${formatPrice(i.price)}`);
  if (i.notes) lines.push(`📝 *Notas:* ${i.notes}`);
  if (i.id) lines.push(`🔖 *Reserva:* #${i.id}`);
  lines.push(``, `¿Me la confirman? 🙌⚡`);
  return lines.join("\n");
}

/** Mensaje 2: la barbería le confirma la cita al cliente */
export function shopConfirmationMessage(i: Info) {
  const lines = [
    `✅🧙‍♂️ *¡Tu cita en ${SHOP.name} está confirmada!* ✨`,
    ``,
    `Hola ${i.name.split(" ")[0]} 👋, ya tenemos todo listo para ti:`,
    ``,
    `✂️ *Servicio:* ${i.service}`,
    `💇‍♂️ *Barbero:* ${i.barber}`,
    `📅 *Fecha:* ${formatLongDate(i.startsAt)}`,
    `🕐 *Hora:* ${formatTime(i.startsAt)}`,
  ];
  if (i.price != null) lines.push(`💵 *Precio:* ${formatPrice(i.price)}`);
  if (i.id) lines.push(`🔖 *Reserva:* #${i.id}`);
  lines.push(
    ``,
    `📍 *Dirección:* ${SHOP.address}`,
    `🛎️ ${SHOP.addressNote}`,
    ``,
    `⏰ Te recomendamos llegar 5 minutos antes.`,
    `🔄 Si necesitas cambiar o cancelar, respóndenos por aquí con tiempo.`,
    ``,
    `¡Nos vemos pronto para hacer magia! 💙⚡💈`,
  );
  return lines.join("\n");
}
