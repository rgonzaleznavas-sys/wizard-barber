"use client";

import { useState } from "react";

/** Dos campos de contraseña con validación; llama onSubmit con la clave válida */
export function PasswordFields({ busy, cta, onSubmit }: { busy: boolean; cta: string; onSubmit: (pw: string) => void }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return setError("Usa al menos 8 caracteres");
    if (pw !== pw2) return setError("Las contraseñas no coinciden");
    setError(null);
    onSubmit(pw);
  }

  return (
    <form onSubmit={submit} className="grid w-full gap-3 text-left">
      <input className="input" type={show ? "text" : "password"} placeholder="Nueva contraseña" value={pw}
        onChange={(e) => setPw(e.target.value)} autoComplete="new-password" required />
      <input className="input" type={show ? "text" : "password"} placeholder="Repite la contraseña" value={pw2}
        onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" required />
      <label className="flex items-center gap-2 text-sm text-mist/70">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="accent-[#3b82ff]" />
        Mostrar contraseña
      </label>
      {error && <p className="text-sm text-red-300">{error}</p>}
      <button disabled={busy} className="btn-magic rounded-2xl py-3.5 font-semibold text-white">{busy ? "Guardando…" : cta}</button>
    </form>
  );
}
