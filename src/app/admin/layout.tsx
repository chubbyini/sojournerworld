import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { SetupNotice } from "@/components/admin/setup-notice";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getKeeperOrNull } from "@/lib/supabase/guard";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return <SetupNotice />;
  }

  const keeper = await getKeeperOrNull();

  if (!keeper) {
    return <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">{children}</div>;
  }

  return (
    <div className="safe-area-pad min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <AdminNav keeperEmail={keeper.email} />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
