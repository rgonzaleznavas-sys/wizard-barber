import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ServicesList } from "@/components/ServicesList";
import { DemoBanner } from "@/components/DemoBanner";
import { SHOP } from "@/lib/config";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] md:max-w-3xl md:px-8">
      <DemoBanner />
      <section className="fade-up flex flex-col items-center pt-8 text-center">
        <Logo size={168} />
        <h1 className="glow-text mt-7 font-display text-[clamp(2rem,9vw,3.5rem)] font-bold tracking-wide text-white">{SHOP.name}</h1>
        <p className="mt-2 text-mist/80">{SHOP.tagline}</p>
        <Link href="/reservar" className="btn-magic mt-8 w-full rounded-2xl py-4 text-lg font-semibold text-white md:max-w-sm">
          Reservar cita
        </Link>
      </section>

      <section className="mt-12">
        <h2 className="mb-4 font-display text-xl text-white">Servicios</h2>
        <ServicesList />
      </section>

      <footer className="mt-12 text-center text-xs text-mist/40">
        <Link href="/admin" className="hover:text-mist/70">Acceso barbería</Link>
      </footer>
    </main>
  );
}
