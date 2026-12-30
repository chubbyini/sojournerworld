import Link from "next/link";
import { redirect } from "next/navigation";
import { SojournerToken } from "@sojournerbuilds/mark/tokens";
import { LoginForm } from "@/components/admin/login-form";
import { SetupNotice } from "@/components/admin/setup-notice";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getKeeperOrNull } from "@/lib/supabase/guard";

export default async function AdminLoginPage() {
  if (!isSupabaseConfigured()) {
    return <SetupNotice />;
  }

  const keeper = await getKeeperOrNull();
  if (keeper) {
    redirect("/admin");
  }

  return (
    <div className="safe-area-pad min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <div className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-8">
        <main className="w-full max-w-md rounded-xl border border-[var(--line)] bg-[var(--pan)] p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <SojournerToken
              variant="waymark"
              size={28}
              spinning={false}
              glow={false}
              title="Sojourner Builds waymark"
            />
            <p className="text-xs font-semibold text-[var(--brass)]">
              Sojourner Logbook
            </p>
          </div>

          <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl leading-tight tracking-tight text-[var(--ink)]">
            Keeper sign in
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--mut)]">
            Sign in with your Keeper credentials to curate Stops, Log Entries, and
            profile details.
          </p>

          <LoginForm />

          <div className="mt-6 border-t border-[var(--line)] pt-4 text-center">
            <Link
              href="/"
              className="hover-brass inline-flex min-h-[44px] items-center rounded-md border border-transparent px-3 text-xs font-semibold text-[var(--mut)]"
            >
              ← Return to the chart
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
