import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { SeedVoyageAdapter } from "./seed-adapter";
import { SupabaseVoyageAdapter } from "./supabase-adapter";
import type { VoyageRepository } from "./types";

export type { VoyageRepository } from "./types";
export { SEED_VOYAGE_DATA } from "./seed-data";
export { SeedVoyageAdapter } from "./seed-adapter";
export { SupabaseVoyageAdapter } from "./supabase-adapter";

export function getVoyageRepository(): VoyageRepository {
  const env = getSupabasePublicEnv();
  const fallback = new SeedVoyageAdapter();

  if (!env) {
    return fallback;
  }

  return new SupabaseVoyageAdapter(async () => {
    return createClient(env.url, env.anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }, fallback);
}
