import Link from "next/link";
import { redirect } from "next/navigation";
import { EntriesBrowser } from "@/components/admin/entries-browser";
import { getKeeperOrNull } from "@/lib/supabase/guard";
import { getKeeperVoyageData } from "../data";

export default async function AdminEntriesPage() {
  const keeper = await getKeeperOrNull();
  if (!keeper) {
    redirect("/admin/login");
  }

  const data = await getKeeperVoyageData();
  const sortedStops = [...data.stops].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--brass)]">
            Log Entries
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)]">
            All Voyage records
          </h1>
          <p className="mt-1 text-sm text-[var(--mut)]">
            Search, filter, toggle published visibility, or open any Log Entry
            to edit.
          </p>
        </div>

        <Link
          href="/admin/entries/new"
          className="hover-brass-fill inline-flex min-h-[44px] items-center rounded-md bg-[var(--brass)] px-4 text-sm font-semibold text-[var(--pan)]"
        >
          + New Log Entry
        </Link>
      </header>

      <EntriesBrowser stops={sortedStops} entries={data.entries} />
    </div>
  );
}
