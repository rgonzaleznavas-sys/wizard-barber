import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// Valores públicos del proyecto (la publishable key es segura en el navegador; la seguridad la da RLS)
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://sjtgkgihjifcziixeblo.supabase.co";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "sb_publishable_PLIOXLlZ8H3LFwBhFZI16Q_5l1adgGR";

/** true cuando faltan las variables de Supabase: la app corre con datos de ejemplo */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO === "1";

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (DEMO_MODE) throw new Error("Supabase no está configurado");
  if (!client) client = createBrowserClient(url!, key!);
  return client;
}
