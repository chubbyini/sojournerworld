import { createClient } from "@supabase/supabase-js";
import { SeedVoyageAdapter } from "./seed-adapter";
import { SupabaseVoyageAdapter } from "./supabase-adapter";
import type { VoyageRepository } from "./types";

export type { VoyageRepository } from "./types";
export { SEED_VOYAGE_DATA } from "./seed-data";
export { SeedVoyageAdapter } from "./seed-adapter";
export { SupabaseVoyageAdapter } from "./supabase-adapter";

export function getVoyageRepository(): VoyageRepository {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const fallback = new SeedVoyageAdapter();

  if (!url || !anonKey) {
    return fallback;
  }

  return new SupabaseVoyageAdapter(async () => {
    return createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }, fallback);
}
