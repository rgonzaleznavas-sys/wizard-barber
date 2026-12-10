"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { bookAppointment, getAvailableSlots, listBarbers, listServices, whatsappLink } from "@/lib/api";
import { customerRequestMessage } from "@/lib/messages";
import { formatLongDate, formatPrice, formatTime, nextDays } from "@/lib/datetime";
import { SHOP } from "@/lib/config";
import type { Barber, Service } from "@/lib/types";
import { DemoBanner } from "@/components/DemoBanner";
import { SpellCast } from "@/components/Magic";

const STEPS = ["Servicio", "Barbero", "Horario", "Tus datos"] as const;

export function BookingFlow() {
  const params = useSearchParams();
  const [step, setStep] = useState(0);
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [service, setService] = useState<Service | null>(null);
  const [barber, setBarber] = useState<Barber | null>(null);
  const days = useMemo(() => nextDays(14), []);
  const [day, setDay] = useState(days[0].key);
  const [slotsData, setSlotsData] = useState<{ key: string; list: string[] } | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [name, setName] = useState(() => (typeof window === "undefined" ? "" : localStorage.getItem("cliente_nombre") ?? ""));
  const [phone, setPhone] = useState(() => (typeof window === "undefined" ? "" : localStorage.getItem("cliente_tel") ?? ""));
  const [notes, setNotes] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneId, setDoneId] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([listServices(), listBarbers()]).then(([s, b]) => {
      setServices(s);
      setBarbers(b);
      const solo = b.length === 1;
      if (solo) setBarber(b[0]); // con un solo barbero se salta ese paso
      const pre = s.find((x) => String(x.id) === params.get("servicio"));
      if (pre) { setService(pre); setStep(solo ? 2 : 1); }
    }).catch(() => setError("No pudimos cargar los servicios. Intenta de nuevo."));
  }, [params]);

  const slotsKey = service && barber ? `${service.id}-${barber.id}-${day}` : "";
  const slots = slotsData?.key === slotsKey ? slotsData.list : null;

  useEffect(() => {
    if (step !== 2 || !service || !barber) return;
    let cancelled = false;
    const key = `${service.id}-${barber.id}-${day}`;
    getAvailableSlots(barber.id, service, day)
      .then((list) => { if (!cancelled) setSlotsData({ key, list }); })
      .catch(() => { if (!cancelled) setSlotsData({ key, list: [] }); });
    return () => { cancelled = true; };
  }, [step, service, barber, day]);

  function pickDay(key: string) {
    setDay(key);
    setSlot(null);
  }

  const skipBarber = barbers.length === 1;
  const visibleSteps = skipBarber ? [0, 2, 3] : [0, 1, 2, 3];

  const canContinue =
    (step === 0 && !!service) ||
    (step === 1 && !!barber) ||
    (step === 2 && !!slot) ||
    (step === 3 && name.trim().length >= 2 && phone.replace(/\D/g, "").length >= 7);

  async function submit() {
    if (!service || !barber || !slot) return;
    setSending(true);
    setError(null);
    try {
      const id = await bookAppointment({ service, barber, startsAt: slot, name: name.trim(), phone: phone.trim(), notes });
      localStorage.setItem("cliente_nombre", name.trim());
      localStorage.setItem("cliente_tel", phone.trim());
      setDoneId(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo reservar. Intenta otro horario.");
    } finally {
      setSending(false);
    }
  }

  function next() {
    if (step < 3) setStep(step === 0 && skipBarber ? 2 : step + 1);
    else submit();
  }

  if (doneId && service && barber && slot) {
    return <Success id={doneId} name={name.trim()} notes={notes} service={service} barber={barber} slot={slot} />;
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-40 md:max-w-2xl md:px-8 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-center gap-3 py-2">
        <button
          onClick={() => (step === 0 ? history.back() : setStep(step === 2 && skipBarber ? 0 : step - 1))}
          className="glass grid h-10 w-10 place-items-center rounded-full text-mist"
          aria-label="Atrás"
        >
          ←
        </button>
        <div className="flex-1">
          <p className="text-xs uppercase tracking-widest text-glow/80">Paso {visibleSteps.indexOf(step) + 1} de {visibleSteps.length}</p>
          <h1 className="font-display text-2xl text-white">{STEPS[step]}</h1>
        </div>
      </header>
      <div className="mt-3 flex gap-1.5">
        {visibleSteps.map((i) => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= step ? "bg-glow shadow-[0_0_10px_#5ec8ff]" : "bg-white/10"}`} />
        ))}
      </div>
      <DemoBanner />

      <div key={step} className="spell-step mt-6">
        {step === 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {services.map((s) => (
              <button key={s.id} data-active={service?.id === s.id} onClick={() => { setService(s); setSlot(null); }}
                className="glass card-select overflow-hidden rounded-2xl text-left">
                {s.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.image_url} alt={s.name} className="aspect-[16/9] w-full object-cover" loading="lazy" />
                )}
                <div className="flex items-start justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold text-white">{s.name}</p>
                    {s.description && <p className="mt-1 text-sm text-mist/70">{s.description}</p>}
                    <p className="mt-2 text-xs text-mist/50">{s.duration_min} min</p>
                  </div>
                  <span className="text-lg font-semibold text-glow">{formatPrice(s.price)}</span>
                </div>
              </button>
            ))}
            {services.length === 0 && !error && [0, 1, 2].map((i) => <div key={i} className="glass h-24 animate-pulse rounded-2xl" />)}
          </div>
        )}

        {step === 1 && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {barbers.map((b) => (
              <button key={b.id} data-active={barber?.id === b.id} onClick={() => { setBarber(b); setSlot(null); }}
                className="glass card-select flex flex-col items-center rounded-2xl p-4 text-center">
                <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-royal to-glow text-2xl font-bold text-white glow-ring">
                  {b.photo_url
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={b.photo_url} alt={b.name} className="h-full w-full object-cover" />
                    : b.name.charAt(0)}
                </div>
                <p className="mt-3 font-semibold text-white">{b.name}</p>
                {b.bio && <p className="mt-1 text-xs text-mist/60">{b.bio}</p>}
              </button>
            ))}
          </div>
        )}

        {step === 2 && (
          <div>
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-2 md:-mx-8 md:px-8">
              {days.map((d) => (
                <button key={d.key} data-active={day === d.key} onClick={() => pickDay(d.key)}
                  className="glass card-select flex w-16 shrink-0 flex-col items-center rounded-2xl py-3">
                  <span className="text-xs capitalize text-mist/60">{d.weekday}</span>
                  <span className="text-xl font-semibold text-white">{d.day}</span>
                  <span className="text-xs capitalize text-mist/60">{d.month}</span>
                </button>
              ))}
            </div>
            <div className="mt-5">
              {slots === null && <div className="grid grid-cols-2 gap-2 min-[330px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5">{Array.from({ length: 9 }).map((_, i) => <div key={i} className="glass h-12 animate-pulse rounded-xl" />)}</div>}
              {slots?.length === 0 && (
                <p className="glass rounded-2xl p-6 text-center text-mist/70">No hay horarios libres este día. Prueba con otra fecha.</p>
              )}
              {slots && slots.length > 0 && (
                <div className="grid grid-cols-2 gap-2 min-[330px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5">
                  {slots.map((s) => (
                    <button key={s} data-active={slot === s} onClick={() => setSlot(s)}
                      className="glass card-select rounded-xl py-3 text-sm font-medium text-white">
                      {formatTime(s)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-4">
            <Field label="Nombre">
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="¿Cómo te llamas?" className="input" />
            </Field>
            <Field label="Teléfono / WhatsApp">
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="6000-0000" className="input" />
            </Field>
            <Field label="Notas (opcional)">
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={300} placeholder="Algo que debamos saber" className="input resize-none" />
            </Field>
          </div>
        )}

        {error && <p className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-glow/10 bg-night/80 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl">
        <div className="mx-auto max-w-md md:max-w-2xl">
          {service && (
            <p className="mb-2 truncate text-center text-xs text-mist/60">
              {service.name}{barber && ` · ${barber.name}`}{slot && ` · ${formatLongDate(slot)}, ${formatTime(slot)}`}
            </p>
          )}
          <button onClick={next} disabled={!canContinue || sending}
            className="btn-magic w-full rounded-2xl py-4 text-lg font-semibold text-white">
            {step < 3 ? "Continuar" : sending ? "Reservando…" : "Reservar"}
          </button>
        </div>
      </div>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-mist/70">{label}</span>
      {children}
    </label>
  );
}

function Success({ id, name, notes, service, barber, slot }: {
  id: number; name: string; notes: string; service: Service; barber: Barber; slot: string;
}) {
  const message = customerRequestMessage({
    id, name, notes, service: service.name, durationMin: service.duration_min, price: service.price,
    barber: barber.name, startsAt: slot,
  });
  const link = whatsappLink(SHOP.whatsapp, message);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-12 text-center">
      <SpellCast />
      <div className="fade-up spell-ring logo-orb relative grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-royal to-glow text-5xl text-white">🪄</div>
      <h1 className="glow-text fade-up mt-8 font-display text-3xl text-white">¡Casi listo!</h1>
      <p className="fade-up mt-3 text-mist/80">
        Tu horario quedó apartado. <strong className="text-white">Confírmalo por WhatsApp</strong> para asegurar tu cita.
      </p>
      <div className="glass fade-up mt-6 w-full rounded-2xl p-5 text-left">
        <Row k="Servicio" v={service.name} />
        <Row k="Barbero" v={barber.name} />
        <Row k="Fecha" v={formatLongDate(slot)} />
        <Row k="Hora" v={formatTime(slot)} />
        <Row k="Precio" v={formatPrice(service.price)} />
        <Row k="Estado" v="Por confirmar" />
      </div>
      <a href={link} target="_blank" rel="noreferrer"
        className="btn-magic mt-6 flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-lg font-semibold text-white">
        <WhatsappIcon /> Confirmar por WhatsApp
      </a>
      <Link href="/" className="glass mt-3 w-full rounded-2xl py-3.5 font-semibold text-mist">Volver al inicio</Link>
    </main>
  );
}

function WhatsappIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden>
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between border-b border-white/5 py-2 last:border-0">
      <span className="text-mist/60">{k}</span>
      <span className="font-medium text-white">{v}</span>
    </div>
  );
}
