import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/admin/profile-form";
import { getKeeperOrNull } from "@/lib/supabase/guard";
import { getKeeperVoyageData } from "../data";

export default async function AdminProfilePage() {
  const keeper = await getKeeperOrNull();
  if (!keeper) {
    redirect("/admin/login");
  }

  const data = await getKeeperVoyageData();

  return (
    <div className="space-y-6">
      <header className="border-b border-[var(--line)] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--brass)]">
          Profile Settings
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)]">
          Identity, channels &amp; skills
        </h1>
        <p className="mt-1 text-sm text-[var(--mut)]">
          Updates here immediately feed both the Voyage home Stop and the
          Ship&apos;s Manifest.
        </p>
      </header>

      <ProfileForm profile={data.profile} />
    </div>
  );
}
