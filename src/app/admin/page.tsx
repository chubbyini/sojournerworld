import Link from "next/link";
import { redirect } from "next/navigation";
import { getKeeperOrNull } from "@/lib/supabase/guard";
import { getKeeperVoyageData } from "./data";

const QUICK_ADD_LINKS = [
  { href: "/admin/entries/new?kind=project", label: "+ New Project" },
  { href: "/admin/entries/new?kind=essay", label: "+ New Essay" },
  { href: "/admin/entries/new?kind=paper", label: "+ New Paper" },
  { href: "/admin/entries/new?kind=idea", label: "+ New Idea" },
];

export default async function AdminOverviewPage() {
  const keeper = await getKeeperOrNull();
  if (!keeper) {
    redirect("/admin/login");
  }

  const data = await getKeeperVoyageData();
  const sortedStops = [...data.stops].sort((a, b) => a.sort_order - b.sort_order);

  const totalPublished = data.entries.filter((e) => e.published).length;
  const totalDrafts = data.entries.length - totalPublished;

  const stopStats = sortedStops.map((stop) => {
    const stopEntries = data.entries.filter((entry) => entry.stop_id === stop.id);
    const published = stopEntries.filter((entry) => entry.published).length;
    const drafts = stopEntries.length - published;
    return { stop, total: stopEntries.length, published, drafts };
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--brass)]">
            Keeper Overview
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)]">
            The Sojourner&apos;s Log
          </h1>
          <p className="mt-1 text-sm text-[var(--mut)]">
            {data.stops.length} Stops, {totalPublished} published Log Entries,
            and {totalDrafts} {totalDrafts === 1 ? "draft" : "drafts"}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_ADD_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hover-brass-fill inline-flex min-h-[44px] items-center rounded-md bg-[var(--brass)] px-3.5 text-xs font-semibold text-[var(--pan)]"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </header>

      <section aria-labelledby="stops-overview-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="stops-overview-heading"
            className="font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]"
          >
            Published vs. draft by Stop
          </h2>
          <Link
            href="/admin/entries"
            className="hover-brass inline-flex min-h-[44px] items-center rounded-md border border-[var(--line)] bg-[var(--pan)] px-3 text-xs font-semibold text-[var(--ink)]"
          >
            Manage all entries →
          </Link>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stopStats.map(({ stop, total, published, drafts }) => (
            <article
              key={stop.id}
              className="flex flex-col justify-between rounded-xl border border-[var(--line)] bg-[var(--pan)] p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: stop.color }}
                    aria-hidden="true"
                  />
                  <h3 className="font-[family-name:var(--font-display)] text-xl text-[var(--ink)]">
                    {stop.title}
                  </h3>
                </div>
                <p className="mt-1 text-xs text-[var(--mut)]">
                  {stop.region_name}
                </p>

                <dl className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[var(--line)] bg-[var(--bg)]/50 p-3 text-center">
                  <div>
                    <dd className="font-[family-name:var(--font-display)] text-xl text-[var(--ink)]">
                      {total}
                    </dd>
                    <dt className="text-[11px] text-[var(--mut)]">Total</dt>
                  </div>
                  <div>
                    <dd className="font-[family-name:var(--font-display)] text-xl text-[var(--brass)]">
                      {published}
                    </dd>
                    <dt className="text-[11px] text-[var(--mut)]">Published</dt>
                  </div>
                  <div>
                    <dd className="font-[family-name:var(--font-display)] text-xl text-[var(--mut)]">
                      {drafts}
                    </dd>
                    <dt className="text-[11px] text-[var(--mut)]">Drafts</dt>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <Link
                  href={`/admin/entries/new?stop=${stop.id}`}
                  className="hover-brass inline-flex min-h-[44px] flex-1 items-center justify-center rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--ink)]"
                >
                  + Add entry
                </Link>
                <Link
                  href="/admin/stops"
                  className="hover-brass inline-flex min-h-[44px] items-center justify-center rounded-md border border-[var(--line)] bg-transparent px-3 text-xs font-semibold text-[var(--mut)]"
                >
                  Edit stop
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
