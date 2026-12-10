"use client";

import { useEffect, useRef, useState } from "react";
import { listAllBarbers, saveBarber, uploadServiceImage, type BarberInput } from "@/lib/api";
import type { AdminBarber } from "@/lib/types";

const EMPTY: BarberInput = { name: "", bio: "", photo_url: null, active: true, sort: 99 };

export function BarbersEditor() {
  const [items, setItems] = useState<AdminBarber[] | null>(null);
  const [editing, setEditing] = useState<BarberInput | null>(null);

  async function reload() {
    try { setItems(await listAllBarbers()); } catch { setItems([]); }
  }

  useEffect(() => {
    listAllBarbers().then(setItems).catch(() => setItems([]));
  }, []);

  if (editing) {
    return <BarberForm initial={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />;
  }

  const activeCount = items?.filter((b) => b.active).length ?? 0;

  return (
    <div>
      <p className="mb-4 text-sm text-mist/60">
        {activeCount <= 1
          ? "Con un solo barbero activo, los clientes no tienen que elegir: la reserva se salta ese paso."
          : "Los clientes eligen con qué barbero reservar. Cada uno tiene su propia agenda."}
      </p>
      <button onClick={() => setEditing({ ...EMPTY, sort: (items?.length ?? 0) + 1 })}
        className="btn-magic mb-4 w-full rounded-2xl py-3.5 font-semibold text-white">
        + Agregar barbero
      </button>
      <div className="grid gap-3">
        {items === null && [0, 1].map((i) => <div key={i} className="glass h-20 animate-pulse rounded-2xl" />)}
        {items?.map((b) => (
          <button key={b.id} onClick={() => setEditing(b)}
            className={`glass card-select flex items-center gap-3 rounded-2xl p-3 text-left ${b.active ? "" : "opacity-50"}`}>
            <Avatar name={b.name} url={b.photo_url} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-white">{b.name}</p>
              {b.bio && <p className="truncate text-sm text-mist/60">{b.bio}</p>}
              {!b.active && <p className="text-xs text-amber-200">Inactivo (no recibe reservas)</p>}
            </div>
            <span className="text-mist/40">✏️</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Avatar({ name, url, size = "h-14 w-14 text-xl" }: { name: string; url: string | null; size?: string }) {
  return (
    <div className={`${size} grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-royal to-glow font-bold text-white glow-ring`}>
      {url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt="" className="h-full w-full object-cover" />
        : (name.charAt(0) || "?")}
    </div>
  );
}

function BarberForm({ initial, onCancel, onSaved }: { initial: BarberInput; onCancel: () => void; onSaved: () => void }) {
  const [b, setB] = useState<BarberInput>(initial);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError("La foto debe pesar menos de 5 MB"); return; }
    setUploading(true);
    setError(null);
    try {
      const url = await uploadServiceImage(file, "barberos");
      setB((prev) => ({ ...prev, photo_url: url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo subir la foto");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (b.name.trim().length < 2) { setError("Escribe el nombre del barbero"); return; }
    setBusy(true);
    setError(null);
    try {
      await saveBarber({ ...b, name: b.name.trim(), bio: b.bio?.trim() || null });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar");
      setBusy(false);
    }
  }

  return (
    <div className="fade-up">
      <button onClick={onCancel} className="mb-4 text-sm text-mist/70">← Volver a barberos</button>
      <h2 className="mb-5 font-display text-xl text-white">{b.id ? "Editar barbero" : "Nuevo barbero"}</h2>

      <div className="mb-5 flex flex-col items-center">
        <button type="button" onClick={() => fileRef.current?.click()} className="relative">
          <Avatar name={b.name} url={b.photo_url} size="h-24 w-24 text-3xl" />
          {uploading && <span className="absolute inset-0 grid place-items-center rounded-full bg-night/70 text-xs text-glow">Subiendo…</span>}
        </button>
        <div className="mt-2 flex gap-3 text-xs">
          <button onClick={() => fileRef.current?.click()} className="text-glow">{b.photo_url ? "Cambiar foto" : "Agregar foto (opcional)"}</button>
          {b.photo_url && <button onClick={() => setB({ ...b, photo_url: null })} className="text-red-300">Quitar</button>}
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} className="hidden" />
      </div>

      <div className="grid gap-3">
        <label className="block">
          <span className="mb-1.5 block text-sm text-mist/70">Nombre</span>
          <input className="input" value={b.name} onChange={(e) => setB({ ...b, name: e.target.value })} placeholder="Ej. Richard" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm text-mist/70">Especialidad (opcional)</span>
          <input className="input" value={b.bio ?? ""} onChange={(e) => setB({ ...b, bio: e.target.value })} placeholder="Ej. Fades y diseños" />
        </label>
        <label className="glass flex items-center justify-between rounded-2xl p-4">
          <span className="text-white">Recibe reservas</span>
          <input type="checkbox" checked={b.active} onChange={(e) => setB({ ...b, active: e.target.checked })} className="h-5 w-5 accent-[#3b82ff]" />
        </label>
      </div>

      {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
      <button onClick={save} disabled={busy || uploading} className="btn-magic mt-5 w-full rounded-2xl py-3.5 font-semibold text-white">
        {busy ? "Guardando…" : "Guardar barbero"}
      </button>
    </div>
  );
}
