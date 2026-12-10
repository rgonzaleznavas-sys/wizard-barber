"use client";

import { useEffect, useState } from "react";
import { getWorkingHours, saveWorkingHours } from "@/lib/api";
import type { DayHours } from "@/lib/types";

const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // lunes primero

export function HoursEditor() {
  const [days, setDays] = useState<DayHours[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    getWorkingHours().then(setDays).catch(() => setMsg({ ok: false, text: "No se pudo cargar el horario" }));
  }, []);

  function update(weekday: number, patch: Partial<DayHours>) {
    setMsg(null);
    setDays((prev) => prev && prev.map((d) => (d.weekday === weekday ? { ...d, ...patch } : d)));
  }

  async function save() {
    if (!days) return;
    setSaving(true);
    setMsg(null);
    try {
      await saveWorkingHours(days);
      setMsg({ ok: true, text: "Horario guardado ✨" });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "No se pudo guardar" });
    } finally {
      setSaving(false);
    }
  }

  if (!days) return <div className="grid gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className="glass h-16 animate-pulse rounded-2xl" />)}</div>;

  return (
    <div>
      <p className="mb-4 text-sm text-mist/60">Marca los días que abre la barbería y a qué hora. Los clientes solo verán horarios dentro de este rango.</p>
      <div className="grid gap-2">
        {ORDER.map((wd) => {
          const d = days.find((x) => x.weekday === wd)!;
          const isOpen = !!d.open;
          return (
            <div key={wd} className={`glass flex flex-wrap items-center gap-3 rounded-2xl p-3 ${isOpen ? "" : "opacity-60"}`}>
              <button
                role="switch"
                aria-checked={isOpen}
                onClick={() => update(wd, isOpen ? { open: null, close: null } : { open: "09:00", close: "19:00" })}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${isOpen ? "bg-arcane shadow-[0_0_12px_#3b82ff]" : "bg-white/15"}`}
                aria-label={`${DAY_NAMES[wd]} abierto`}
              >
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${isOpen ? "left-6" : "left-1"}`} />
              </button>
              <span className="w-24 font-medium text-white">{DAY_NAMES[wd]}</span>
              {isOpen ? (
                <div className="flex flex-1 items-center gap-2">
                  <input type="time" step={1800} value={d.open ?? ""} onChange={(e) => update(wd, { open: e.target.value })} className="input !w-auto flex-1 !py-2" />
                  <span className="text-mist/50">a</span>
                  <input type="time" step={1800} value={d.close ?? ""} onChange={(e) => update(wd, { close: e.target.value })} className="input !w-auto flex-1 !py-2" />
                </div>
              ) : (
                <span className="text-sm text-mist/50">Cerrado</span>
              )}
            </div>
          );
        })}
      </div>
      {msg && <p className={`mt-4 text-sm ${msg.ok ? "text-emerald-300" : "text-red-300"}`}>{msg.text}</p>}
      <button onClick={save} disabled={saving} className="btn-magic mt-5 w-full rounded-2xl py-3.5 font-semibold text-white">
        {saving ? "Guardando…" : "Guardar horario"}
      </button>
    </div>
  );
}
