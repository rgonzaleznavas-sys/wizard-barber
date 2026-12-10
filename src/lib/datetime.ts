import { SHOP } from "./config";

const tz = SHOP.timezone;

export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("es", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: tz }).format(new Date(iso));
}

export function formatLongDate(iso: string) {
  const s = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(new Date(iso));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Fecha local de la barbería en formato YYYY-MM-DD */
export function localDateKey(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Próximos N días como { key: YYYY-MM-DD, weekday, day, month } */
export function nextDays(n: number) {
  const out: { key: string; weekday: string; day: string; month: string }[] = [];
  const now = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(now.getTime() + i * 86400000);
    out.push({
      key: localDateKey(d),
      weekday: new Intl.DateTimeFormat("es", { weekday: "short", timeZone: tz }).format(d).replace(".", ""),
      day: new Intl.DateTimeFormat("es", { day: "numeric", timeZone: tz }).format(d),
      month: new Intl.DateTimeFormat("es", { month: "short", timeZone: tz }).format(d).replace(".", ""),
    });
  }
  return out;
}

export function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: SHOP.currency,
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2,
  }).format(n);
}
