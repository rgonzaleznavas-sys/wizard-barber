"use client";

import { useEffect, useRef, useState } from "react";
import { listAllServices, saveService, uploadServiceImage, type ServiceInput } from "@/lib/api";
import { formatPrice } from "@/lib/datetime";
import type { AdminService } from "@/lib/types";

const EMPTY: ServiceInput = { name: "", description: "", duration_min: 30, price: 10, image_url: null, active: true, sort: 99 };

export function ServicesEditor() {
  const [items, setItems] = useState<AdminService[] | null>(null);
  const [editing, setEditing] = useState<ServiceInput | null>(null);

  async function reload() {
    try { setItems(await listAllServices()); } catch { setItems([]); }
  }

  useEffect(() => {
    listAllServices().then(setItems).catch(() => setItems([]));
  }, []);

  if (editing) {
    return <ServiceForm initial={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />;
  }

  return (
    <div>
      <button
        onClick={() => setEditing({ ...EMPTY, sort: (items?.length ?? 0) + 1 })}
        className="btn-magic mb-4 w-full rounded-2xl py-3.5 font-semibold text-white"
      >
        + Nuevo servicio
      </button>
      <div className="grid gap-3">
        {items === null && [0, 1, 2].map((i) => <div key={i} className="glass h-24 animate-pulse rounded-2xl" />)}
        {items?.map((s) => (
          <button key={s.id} onClick={() => setEditing(s)}
            className={`glass card-select flex items-center gap-3 rounded-2xl p-3 text-left ${s.active ? "" : "opacity-50"}`}>
            <Thumb url={s.image_url} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-white">{s.name}</p>
              <p className="text-sm text-mist/60">{s.duration_min} min · {formatPrice(Number(s.price))}</p>
              {!s.active && <p className="text-xs text-amber-200">Oculto para clientes</p>}
            </div>
            <span className="text-mist/40">✏️</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Thumb({ url, size = "h-16 w-16" }: { url: string | null; size?: string }) {
  return (
    <div className={`${size} shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-royal-deep to-arcane/60 glow-ring`}>
      {url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt="" className="h-full w-full object-cover" />
        : <div className="grid h-full w-full place-items-center text-2xl">💈</div>}
    </div>
  );
}

function ServiceForm({ initial, onCancel, onSaved }: { initial: ServiceInput; onCancel: () => void; onSaved: () => void }) {
  const [s, setS] = useState<ServiceInput>({ ...initial, price: Number(initial.price) });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError("La imagen debe pesar menos de 5 MB"); return; }
    setUploading(true);
    setError(null);
    try {
      const url = await uploadServiceImage(file);
      setS((prev) => ({ ...prev, image_url: url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo subir la imagen");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (s.name.trim().length < 2) { setError("Ponle un nombre al servicio"); return; }
    if (!(s.duration_min > 0)) { setError("La duración debe ser mayor a 0"); return; }
    setBusy(true);
    setError(null);
    try {
      await saveService({ ...s, name: s.name.trim(), description: s.description?.trim() || null });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar");
      setBusy(false);
    }
  }

  return (
    <div className="fade-up">
      <button onClick={onCancel} className="mb-4 text-sm text-mist/70">← Volver a servicios</button>
      <h2 className="mb-4 font-display text-xl text-white">{s.id ? "Editar servicio" : "Nuevo servicio"}</h2>

      <button type="button" onClick={() => fileRef.current?.click()}
        className="glass relative mb-4 block aspect-[16/10] w-full overflow-hidden rounded-2xl">
        {s.image_url
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={s.image_url} alt="" className="h-full w-full object-cover" />
          : <div className="grid h-full place-items-center text-mist/60"><span>📷<br />Toca para agregar una foto del corte</span></div>}
        {uploading && <div className="absolute inset-0 grid place-items-center bg-night/70 text-glow">Subiendo…</div>}
        {s.image_url && !uploading && <span className="absolute bottom-2 right-2 rounded-full bg-night/80 px-3 py-1 text-xs text-mist">Cambiar foto</span>}
      </button>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} className="hidden" />
      {s.image_url && (
        <button onClick={() => setS({ ...s, image_url: null })} className="-mt-2 mb-4 text-xs text-red-300">Quitar foto</button>
      )}

      <div className="grid gap-3">
        <label className="block">
          <span className="mb-1.5 block text-sm text-mist/70">Nombre</span>
          <input className="input" value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} placeholder="Ej. Fade con diseño" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-mist/70">Descripción</span>
          <textarea className="input resize-none" rows={2} value={s.description ?? ""} onChange={(e) => setS({ ...s, description: e.target.value })} placeholder="Qué incluye" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-sm text-mist/70">Precio (USD)</span>
            <input className="input" type="number" inputMode="decimal" min={0} step={0.5} value={s.price}
              onChange={(e) => setS({ ...s, price: Number(e.target.value) })} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-mist/70">Duración</span>
            <select className="input" value={s.duration_min} onChange={(e) => setS({ ...s, duration_min: Number(e.target.value) })}>
              {[15, 30, 45, 60, 75, 90, 120].map((m) => <option key={m} value={m}>{m} min</option>)}
            </select>
          </label>
        </div>
        <label className="glass flex items-center justify-between rounded-2xl p-4">
          <span className="text-white">Visible para clientes</span>
          <input type="checkbox" checked={s.active} onChange={(e) => setS({ ...s, active: e.target.checked })} className="h-5 w-5 accent-[#3b82ff]" />
        </label>
      </div>

      {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
      <button onClick={save} disabled={busy || uploading} className="btn-magic mt-5 w-full rounded-2xl py-3.5 font-semibold text-white">
        {busy ? "Guardando…" : "Guardar servicio"}
      </button>
    </div>
  );
}
