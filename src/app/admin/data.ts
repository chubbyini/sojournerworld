import type { VoyageData } from "@/domain/types";
import { SupabaseVoyageAdapter } from "@/lib/repository/supabase-adapter";
import type { VoyageRepository } from "@/lib/repository/types";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const THROWING_FALLBACK: VoyageRepository = {
  async getVoyageData() {
    throw new Error(
      "Unable to load live Voyage records from Supabase for the Keeper console. Refusing to fall back to seed data.",
    );
  },
};

/**
 * Loads live Voyage data with the authenticated Keeper's Supabase session cookies
 * so Row Level Security (`entries_keeper_select`) returns draft entries too.
 * Never falls back to seed data inside `/admin`.
 */
export async function getKeeperVoyageData(): Promise<VoyageData> {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to use the Keeper console.",
    );
  }

  const adapter = new SupabaseVoyageAdapter(
    createServerSupabaseClient,
    THROWING_FALLBACK,
  );
  return adapter.getVoyageData({ includeUnpublished: true });
}
