"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { Logo } from "@/components/Logo";
import { PasswordFields } from "../PasswordFields";

type State = "verifying" | "ready" | "invalid" | "done";

export function NewPassword() {
  const params = useSearchParams();
  const router = useRouter();
  const [state, setState] = useState<State>("verifying");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const type = (params.get("type") ?? "recovery") as EmailOtpType;
  const isInvite = type === "invite";

  useEffect(() => {
    const tokenHash = params.get("token_hash");
    const sb = getSupabase();
    let cancelled = false;
    (async () => {
      if (tokenHash) {
        const { error } = await sb.auth.verifyOtp({ token_hash: tokenHash, type });
        if (!cancelled) setState(error ? "invalid" : "ready");
      } else {
        // Ya con sesión (por ejemplo, si el enlace ya se abrió en este navegador)
        const { data } = await sb.auth.getSession();
        if (!cancelled) setState(data.session ? "ready" : "invalid");
      }
    })();
    return () => { cancelled = true; };
  }, [params, type]);

  async function save(pw: string) {
    setBusy(true);
    setError(null);
    const { error } = await getSupabase().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) {
      setError(error.message.includes("different") ? "La nueva contraseña debe ser distinta a la anterior" : "No se pudo guardar. Intenta de nuevo.");
      return;
    }
    setState("done");
    setTimeout(() => router.replace("/admin"), 1800);
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-6 py-10 text-center">
      <Logo size={96} />
      {state === "verifying" && <p className="mt-8 text-mist/70">Verificando enlace…</p>}
      {state === "invalid" && (
        <>
          <h1 className="mt-6 font-display text-2xl text-white">Enlace vencido</h1>
          <p className="mt-3 text-mist/70">Este enlace ya se usó o expiró. Pide uno nuevo desde el panel.</p>
          <Link href="/admin" className="btn-magic mt-6 w-full rounded-2xl py-3.5 font-semibold text-white">Ir al panel</Link>
        </>
      )}
      {state === "ready" && (
        <>
          <h1 className="mt-6 font-display text-2xl text-white">{isInvite ? "Crea tu contraseña" : "Nueva contraseña"}</h1>
          <p className="mb-6 mt-2 text-sm text-mist/70">
            {isInvite ? "Bienvenido al panel de Bluewizard 🧙‍♂️ Elige una contraseña para entrar." : "Elige una contraseña nueva para tu cuenta."}
          </p>
          <PasswordFields busy={busy} cta="Guardar contraseña" onSubmit={save} />
          {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
        </>
      )}
      {state === "done" && (
        <>
          <div className="spell-ring logo-orb relative mt-8 grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-royal to-glow text-3xl">✓</div>
          <h1 className="mt-6 font-display text-2xl text-white">¡Listo!</h1>
          <p className="mt-2 text-mist/70">Tu contraseña quedó guardada. Entrando al panel…</p>
        </>
      )}
    </main>
  );
}
