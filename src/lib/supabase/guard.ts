import { isSupabaseConfigured } from "./env";
import { createServerSupabaseClient } from "./server";

export interface KeeperIdentity {
  userId: string;
  email: string | null;
}

export class UnauthorizedKeeperError extends Error {
  constructor(message = "Keeper authentication required.") {
    super(message);
    this.name = "UnauthorizedKeeperError";
  }
}

export async function getKeeperOrNull(): Promise<KeeperIdentity | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data: adminRow, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !adminRow) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? null,
  };
}

export async function requireKeeper(): Promise<KeeperIdentity> {
  const keeper = await getKeeperOrNull();
  if (!keeper) {
    throw new UnauthorizedKeeperError("Keeper authentication required.");
  }

  return keeper;
}
