"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { EntryKind, LogEntry, Stop, StopId } from "@/domain/types";
import { EntryPublishToggle } from "./entry-publish-toggle";

interface EntriesBrowserProps {
  stops: Stop[];
  entries: LogEntry[];
}

const KIND_OPTIONS: Array<{ value: "all" | EntryKind; label: string }> = [
  { value: "all", label: "All kinds" },
  { value: "project", label: "Project" },
  { value: "essay", label: "Essay" },
  { value: "paper", label: "Paper" },
  { value: "experience", label: "Experience" },
  { value: "education", label: "Education" },
  { value: "idea", label: "Idea" },
];

export function EntriesBrowser({ stops, entries }: EntriesBrowserProps) {
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | EntryKind>("all");
  const [stopFilter, setStopFilter] = useState<"all" | StopId>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "draft"
  >("all");
  const [publishedMap, setPublishedMap] = useState<Record<string, boolean>>(
    () =>
      Object.fromEntries(entries.map((entry) => [entry.id, entry.published])),
  );

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();

    return stops
      .filter((stop) => stopFilter === "all" || stop.id === stopFilter)
      .map((stop) => {
        const stopEntries = entries
          .filter((entry) => entry.stop_id === stop.id)
          .filter((entry) => kindFilter === "all" || entry.kind === kindFilter)
          .filter((entry) => {
            const isPub = publishedMap[entry.id] ?? entry.published;
            if (statusFilter === "published") return isPub;
            if (statusFilter === "draft") return !isPub;
            return true;
          })
          .filter((entry) => {
            if (!q) return true;
            return (
              entry.title.toLowerCase().includes(q) ||
              entry.subtitle.toLowerCase().includes(q) ||
              entry.file_name.toLowerCase().includes(q) ||
              entry.id.toLowerCase().includes(q) ||
              entry.tags.some((tag) => tag.toLowerCase().includes(q))
            );
          })
          .sort((a, b) => a.sort_order - b.sort_order);

        return { stop, entries: stopEntries };
      })
      .filter((group) => group.entries.length > 0);
  }, [entries, kindFilter, publishedMap, query, statusFilter, stopFilter, stops]);

  const totalMatches = grouped.reduce(
    (sum, group) => sum + group.entries.length,
    0,
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-xl border border-[var(--line)] bg-[var(--pan)] p-4 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label
            htmlFor="entries-search"
            className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--mut)]"
          >
            Search
          </label>
          <input
            id="entries-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, file name, tag, or ID..."
            className="mt-1 min-h-[44px] w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
          />
        </div>

        <div>
          <label
            htmlFor="entries-stop-filter"
            className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--mut)]"
          >
            Stop
          </label>
          <select
            id="entries-stop-filter"
            value={stopFilter}
            onChange={(e) => setStopFilter(e.target.value as "all" | StopId)}
            className="mt-1 min-h-[44px] w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
          >
            <option value="all">All stops</option>
            {stops.map((stop) => (
              <option key={stop.id} value={stop.id}>
                {stop.title}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="entries-kind-filter"
              className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--mut)]"
            >
              Kind
            </label>
            <select
              id="entries-kind-filter"
              value={kindFilter}
              onChange={(e) =>
                setKindFilter(e.target.value as "all" | EntryKind)
              }
              className="mt-1 min-h-[44px] w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-2 text-sm text-[var(--ink)]"
            >
              {KIND_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="entries-status-filter"
              className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--mut)]"
            >
              Status
            </label>
            <select
              id="entries-status-filter"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as "all" | "published" | "draft",
                )
              }
              className="mt-1 min-h-[44px] w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-2 text-sm text-[var(--ink)]"
            >
              <option value="all">All</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
      </div>

      <p className="text-xs text-[var(--mut)]">
        Showing {totalMatches} of {entries.length} Log Entries.
      </p>

      {grouped.length === 0 ? (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--pan)] p-8 text-center">
          <p className="text-sm text-[var(--mut)]">
            No Log Entries match the current filters.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(({ stop, entries: stopEntries }) => (
            <section
              key={stop.id}
              aria-labelledby={`stop-group-${stop.id}`}
              className="rounded-xl border border-[var(--line)] bg-[var(--pan)] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: stop.color }}
                    aria-hidden="true"
                  />
                  <h2
                    id={`stop-group-${stop.id}`}
                    className="font-[family-name:var(--font-display)] text-xl text-[var(--ink)]"
                  >
                    {stop.title}
                  </h2>
                  <span className="text-xs text-[var(--mut)]">
                    {stop.region_name}
                  </span>
                </div>
                <Link
                  href={`/admin/entries/new?stop=${stop.id}`}
                  className="hover-brass inline-flex min-h-[44px] items-center rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--ink)]"
                >
                  + Add here
                </Link>
              </div>

              <ul className="mt-3 divide-y divide-[var(--line)]/60">
                {stopEntries.map((entry) => {
                  const isPub = publishedMap[entry.id] ?? entry.published;
                  return (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--ink)]">
                            {entry.title}
                          </span>
                          <span className="rounded border border-[var(--line)] bg-[var(--bg)] px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-[var(--mut)]">
                            {entry.kind}
                          </span>
                          {entry.featured_in_manifest ? (
                            <span className="rounded border border-[var(--brass-stroke)]/40 bg-[var(--brass)]/10 px-1.5 py-0.5 text-[11px] font-medium text-[var(--brass)]">
                              Manifest
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate font-mono text-xs text-[var(--mut)]">
                          {entry.file_name} · order {entry.sort_order}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <EntryPublishToggle
                          entryId={entry.id}
                          title={entry.title}
                          published={isPub}
                          onChanged={(next) =>
                            setPublishedMap((prev) => ({
                              ...prev,
                              [entry.id]: next,
                            }))
                          }
                        />
                        <Link
                          href={`/admin/entries/${encodeURIComponent(entry.id)}`}
                          className="hover-brass inline-flex min-h-[44px] items-center rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--ink)]"
                        >
                          Edit
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
