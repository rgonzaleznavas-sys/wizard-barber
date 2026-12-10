"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { DEMO_MODE, getSupabase } from "@/lib/supabase";
import { listAppointments, setAppointmentStatus, whatsappLink } from "@/lib/api";
import { formatLongDate, formatTime, nextDays } from "@/lib/datetime";
import { shopConfirmationMessage } from "@/lib/messages";
import type { Appointment, AppointmentStatus } from "@/lib/types";
import { Logo } from "@/components/Logo";
import { TEST_ADMIN } from "@/lib/config";
import { DemoBanner } from "@/components/DemoBanner";
import { HoursEditor } from "./HoursEditor";
import { ServicesEditor } from "./ServicesEditor";
import { BarbersEditor } from "./BarbersEditor";

type AuthState = "loading" | "out" | "forbidden" | "in";

export function AdminPanel() {
  const [auth, setAuth] = useState<AuthState>(DEMO_MODE ? "in" : "loading");

  useEffect(() => {
    if (DEMO_MODE) return;
    const sb = getSupabase();
    const check = async (session: Session | null) => {
      if (!session) return setAuth("out");
      const { data } = await sb.from("admins").select("user_id").eq("user_id", session.user.id).maybeSingle();
      setAuth(data ? "in" : "forbidden");
    };
    sb.auth.getSession().then(({ data }) => check(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => { check(session); });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (auth === "loading") return <Centered><div className="glass h-12 w-40 animate-pulse rounded-xl" /></Centered>;
  if (auth === "out") return <Login />;
  if (auth === "forbidden") {
    return (
      <Centered>
        <p className="text-mist/80">Esta cuenta no tiene acceso al panel.</p>
        <button onClick={() => getSupabase().auth.signOut()} className="glass mt-4 rounded-xl px-4 py-2 text-glow">Cerrar sesión</button>
      </Centered>
    );
  }
  return <AdminShell />;
}

function Centered({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-6 text-center">{children}</main>;
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function signIn(creds: { email: string; password: string }) {
    setBusy(true);
    setError(null);
    const { error } = await getSupabase().auth.signInWithPassword(creds);
    if (error) setError("Correo o contraseña incorrectos");
    setBusy(false);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    signIn({ email, password });
  }

  return (
    <Centered>
      <Logo size={96} />
      <h1 className="mt-6 font-display text-2xl text-white">Panel de la barbería</h1>
      <form onSubmit={submit} className="mt-6 grid w-full gap-3 text-left">
        <input className="input" type="email" placeholder="Correo" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        <input className="input" type="password" placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        {error && <p className="text-sm text-red-300">{error}</p>}
        <button disabled={busy} className="btn-magic rounded-2xl py-3.5 font-semibold text-white">{busy ? "Entrando…" : "Entrar"}</button>
      </form>
      {TEST_ADMIN && (
        <button onClick={() => signIn(TEST_ADMIN!)} disabled={busy}
          className="glass mt-3 w-full rounded-2xl py-3.5 font-semibold text-glow">
          🧪 Entrar como prueba
        </button>
      )}
    </Centered>
  );
}

const STATUS_STYLE: Record<AppointmentStatus, string> = {
  pendiente: "bg-amber-400/10 text-amber-200 border-amber-200/30",
  confirmada: "bg-glow/15 text-glow border-glow/30",
  completada: "bg-emerald-400/10 text-emerald-300 border-emerald-300/30",
  cancelada: "bg-red-400/10 text-red-300 border-red-300/30",
};

const TABS = [
  { id: "citas", label: "📅 Citas" },
  { id: "horario", label: "🕐 Horario" },
  { id: "servicios", label: "✂️ Servicios" },
  { id: "barberos", label: "💈 Barberos" },
] as const;
type Tab = (typeof TABS)[number]["id"];

function AdminShell() {
  const [tab, setTab] = useState<Tab>("citas");
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Logo size={44} aura={false} />
          <div>
            <p className="text-xs uppercase tracking-widest text-glow/80">Panel</p>
            <h1 className="font-display text-2xl text-white">{TABS.find((t) => t.id === tab)!.label.split(" ")[1]}</h1>
          </div>
        </div>
        {!DEMO_MODE && (
          <button onClick={() => getSupabase().auth.signOut()} className="glass rounded-xl px-3 py-2 text-sm text-mist">Salir</button>
        )}
      </header>
      <DemoBanner />
      <nav className="glass mt-5 grid grid-cols-4 gap-1 rounded-2xl p-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex min-w-0 flex-col items-center rounded-xl py-2 text-[11px] font-medium min-[360px]:text-xs transition-all ${tab === t.id ? "bg-gradient-to-br from-royal to-arcane text-white shadow-[0_0_16px_-2px_#3b82ff]" : "text-mist/70"}`}>
            <span className="text-lg leading-none">{t.label.split(" ")[0]}</span>
            <span className="mt-1">{t.label.split(" ")[1]}</span>
          </button>
        ))}
      </nav>
      <div key={tab} className="fade-up mt-5">
        {tab === "citas" && <Dashboard />}
        {tab === "horario" && <HoursEditor />}
        {tab === "servicios" && <ServicesEditor />}
        {tab === "barberos" && <BarbersEditor />}
      </div>
    </main>
  );
}

function confirmationFor(a: Appointment) {
  return shopConfirmationMessage({
    id: a.id, name: a.customer_name, service: a.service?.name ?? "", price: a.service?.price,
    barber: a.barber?.name ?? "", startsAt: a.starts_at,
  });
}

function Dashboard() {
  const days = useMemo(() => nextDays(14), []);
  const [day, setDay] = useState(days[0].key);
  const [data, setData] = useState<{ day: string; items: Appointment[] } | null>(null);
  const items = data?.day === day ? data.items : null;

  const load = useCallback(async () => {
    // El día local de la barbería: de 00:00 a 24:00 (zona horaria fija UTC-5 en Panamá)
    const from = new Date(`${day}T00:00:00-05:00`).toISOString();
    const to = new Date(new Date(from).getTime() + 86400000).toISOString();
    let list: Appointment[] = [];
    try { list = await listAppointments(from, to); } catch { /* sin datos */ }
    setData({ day, items: list });
  }, [day]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function change(id: number, status: AppointmentStatus) {
    await setAppointmentStatus(id, status);
    load();
  }

  const active = items?.filter((a) => a.status !== "cancelada").length ?? 0;
  const pending = items?.filter((a) => a.status === "pendiente").length ?? 0;

  return (
    <div>
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-2">
        {days.map((d) => (
          <button key={d.key} data-active={day === d.key} onClick={() => setDay(d.key)}
            className="glass card-select flex w-16 shrink-0 flex-col items-center rounded-2xl py-3">
            <span className="text-xs capitalize text-mist/60">{d.weekday}</span>
            <span className="text-xl font-semibold text-white">{d.day}</span>
            <span className="text-xs capitalize text-mist/60">{d.month}</span>
          </button>
        ))}
      </div>

      <p className="mt-4 text-sm text-mist/60">{active} {active === 1 ? "cita" : "citas"} este día{pending > 0 && <span className="text-amber-200"> · {pending} por confirmar</span>}</p>

      <div className="mt-3 grid gap-3">
        {items === null && [0, 1, 2].map((i) => <div key={i} className="glass h-28 animate-pulse rounded-2xl" />)}
        {items?.length === 0 && <p className="glass rounded-2xl p-6 text-center text-mist/60">Sin citas para este día.</p>}
        {items?.map((a) => (
          <div key={a.id} className={`glass fade-up rounded-2xl p-4 ${a.status === "cancelada" ? "opacity-50" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-2xl font-semibold text-white">{formatTime(a.starts_at)}</p>
                <p className="text-xs text-mist/50">{formatLongDate(a.starts_at)} · hasta {formatTime(a.ends_at)}</p>
              </div>
              <span className={`rounded-full border px-2.5 py-1 text-xs capitalize ${STATUS_STYLE[a.status]}`}>{a.status}</span>
            </div>
            <div className="mt-3 text-sm">
              <p className="font-medium text-white">{a.customer_name}</p>
              <p className="text-mist/70">{a.service?.name} · {a.barber?.name}</p>
              {a.notes && <p className="mt-1 italic text-mist/50">“{a.notes}”</p>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {a.status === "pendiente" && (
                <a href={whatsappLink(a.customer_phone, confirmationFor(a))} target="_blank" rel="noreferrer"
                  onClick={() => change(a.id, "confirmada")}
                  className="btn-magic rounded-xl px-3 py-2 text-sm font-semibold text-white">
                  ✅ Confirmar por WhatsApp
                </a>
              )}
              <a href={whatsappLink(a.customer_phone, `Hola ${a.customer_name.split(" ")[0]} 👋, te escribimos de Bluewizard 🧙‍♂️ sobre tu cita del ${formatLongDate(a.starts_at)} a las ${formatTime(a.starts_at)}.`)}
                target="_blank" rel="noreferrer" className="glass rounded-xl px-3 py-2 text-sm text-glow">
                💬 {a.customer_phone}
              </a>
              {a.status === "pendiente" && (
                <button onClick={() => change(a.id, "cancelada")} className="glass rounded-xl px-3 py-2 text-sm text-red-300">Cancelar</button>
              )}
              {a.status === "confirmada" && (
                <>
                  <button onClick={() => change(a.id, "completada")} className="glass rounded-xl px-3 py-2 text-sm text-emerald-300">Completada</button>
                  <button onClick={() => change(a.id, "cancelada")} className="glass rounded-xl px-3 py-2 text-sm text-red-300">Cancelar</button>
                </>
              )}
              {(a.status === "completada" || a.status === "cancelada") && (
                <button onClick={() => change(a.id, "confirmada")} className="glass rounded-xl px-3 py-2 text-sm text-mist">Reabrir</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
