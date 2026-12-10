import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** true cuando faltan las variables de Supabase: la app corre con datos de ejemplo */
export const DEMO_MODE = !url || !key;

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (DEMO_MODE) throw new Error("Supabase no está configurado");
  if (!client) client = createBrowserClient(url!, key!);
  return client;
}
