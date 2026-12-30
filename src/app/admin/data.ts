import type { VoyageData } from "@/domain/types";
import { SeedVoyageAdapter } from "@/lib/repository/seed-adapter";
import { SupabaseVoyageAdapter } from "@/lib/repository/supabase-adapter";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * Loads Voyage data with the authenticated Keeper's Supabase session cookies
 * so Row Level Security (`entries_keeper_select`) returns draft entries too.
 */
export async function getKeeperVoyageData(): Promise<VoyageData> {
  const fallback = new SeedVoyageAdapter();

  if (!isSupabaseConfigured()) {
    return fallback.getVoyageData({ includeUnpublished: true });
  }

  const adapter = new SupabaseVoyageAdapter(
    createServerSupabaseClient,
    fallback,
  );
  return adapter.getVoyageData({ includeUnpublished: true });
}
