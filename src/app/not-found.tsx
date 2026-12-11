import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-6 py-12 text-center">
      <Logo size={120} />
      <h1 className="glow-text mt-8 font-display text-3xl text-white">Esta página desapareció</h1>
      <p className="mt-3 text-mist/70">Parece que el mago la hizo desaparecer 🪄</p>
      <Link href="/" className="btn-magic mt-8 w-full rounded-2xl py-4 font-semibold text-white">Volver al inicio</Link>
    </main>
  );
}
