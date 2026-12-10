import { DEMO_MODE } from "@/lib/supabase";

export function DemoBanner() {
  if (!DEMO_MODE) return null;
  return (
    <div className="mx-auto mt-3 w-fit rounded-full border border-glow/30 bg-royal-deep/40 px-3 py-1 text-xs text-mist">
      Modo demo: los datos son de ejemplo
    </div>
  );
}
