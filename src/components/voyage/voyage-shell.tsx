"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SojournerToken } from "@sojournerbuilds/mark/tokens";
import type { StopId, VoyageData } from "@/domain/types";
import {
  buildFinaleSummary,
  countPassportStamps,
  getEntriesForStop,
  isStopStamped,
  searchVoyageEntries,
} from "@/domain/voyage";
import {
  THEME_STORAGE_KEY,
  parseThemePreference,
  resolveTheme,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";
import { DetailPanel } from "./detail-panel";
import { OverlayDialog } from "./overlay-dialog";
import { toSafeMailto } from "./safe-href";
import { createSoundController, type SoundController } from "./sound";
import { loadSeenIds, saveSeenIds } from "./stamp-storage";
import { StopBar } from "./stop-bar";
import { VoyageChart, type VoyageChartHandle } from "./voyage-chart";

interface VoyageShellProps {
  data: VoyageData;
}

type OverlayMode = "pending" | "intro" | "finale" | "none";

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export function VoyageShell({ data }: VoyageShellProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const chartRef = useRef<VoyageChartHandle | null>(null);
  const soundRef = useRef<SoundController | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(false);

  const orderedStops = useMemo(
    () => [...data.stops].sort((a, b) => a.sort_order - b.sort_order),
    [data.stops],
  );

  // Deterministic initial state for SSR/hydration safety (PORT-001).
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");
  const [overlay, setOverlay] = useState<OverlayMode>("pending");
  const [activeStopId, setActiveStopId] = useState<StopId | null>(null);
  const [openEntryId, setOpenEntryId] = useState<string | null>(null);
  const [seenIds, setSeenIds] = useState<Set<string>>(() => new Set());
  const [sessionVisitedStops, setSessionVisitedStops] = useState<Set<StopId>>(
    () => new Set(),
  );
  const [sessionOpenedIds, setSessionOpenedIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [lastStampedStopId, setLastStampedStopId] = useState<StopId | null>(
    null,
  );
  const [soundOn, setSoundOn] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [courseBanner, setCourseBanner] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  // Sync theme, persisted stamps, and deep-link hash after mount.
  useEffect(() => {
    mountedRef.current = true;
    soundRef.current = createSoundController();

    // Theme sync
    let pref: ThemePreference = "system";
    try {
      pref = parseThemePreference(
        window.localStorage.getItem(THEME_STORAGE_KEY),
      );
    } catch {
      pref = "system";
    }
    const mq =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;
    const applyResolved = (nextPref: ThemePreference) => {
      const resolved = resolveTheme(nextPref, Boolean(mq?.matches));
      setResolvedTheme(resolved);
    };
    applyResolved(pref);

    const onSchemeChange = () => {
      let currentPref: ThemePreference = "system";
      try {
        currentPref = parseThemePreference(
          window.localStorage.getItem(THEME_STORAGE_KEY),
        );
      } catch {
        currentPref = "system";
      }
      if (currentPref === "system") {
        applyResolved("system");
      }
    };
    mq?.addEventListener?.("change", onSchemeChange);

    // Load persistent Passport Stamps safely
    setSeenIds(loadSeenIds());

    // Deep-link hash skips Intro without flashing it; otherwise open Intro.
    const hash = window.location.hash.replace(/^#/, "").trim().toLowerCase();
    const targetStop = hash
      ? orderedStops.find((s) => s.id === hash)
      : undefined;
    if (targetStop) {
      setOverlay("none");
      setActiveStopId(targetStop.id);
      setSessionVisitedStops(new Set([targetStop.id]));
      setLiveAnnouncement(
        `Stop ${targetStop.sort_order}: ${targetStop.region_name} — ${targetStop.title}`,
      );
    } else {
      setOverlay("intro");
    }

    return () => {
      mountedRef.current = false;
      mq?.removeEventListener?.("change", onSchemeChange);
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
      soundRef.current?.dispose();
      soundRef.current = null;
    };
  }, [orderedStops]);

  const stampedStopIds = useMemo(() => {
    const out = new Set<StopId>();
    for (const stop of orderedStops) {
      const entries = getEntriesForStop(data, stop.id);
      if (isStopStamped(entries, seenIds)) {
        out.add(stop.id);
      }
    }
    return out;
  }, [data, orderedStops, seenIds]);

  const stampsCount = useMemo(
    () => countPassportStamps(data, seenIds),
    [data, seenIds],
  );

  const activeStop = useMemo(
    () =>
      activeStopId
        ? orderedStops.find((s) => s.id === activeStopId) ?? null
        : null,
    [activeStopId, orderedStops],
  );

  const activeEntries = useMemo(
    () => (activeStopId ? getEntriesForStop(data, activeStopId) : []),
    [data, activeStopId],
  );

  const searchResults = useMemo(
    () => searchVoyageEntries(data, searchQuery),
    [data, searchQuery],
  );

  const finaleSummary = useMemo(
    () =>
      buildFinaleSummary(data, seenIds, sessionVisitedStops, sessionOpenedIds),
    [data, seenIds, sessionVisitedStops, sessionOpenedIds],
  );

  const showCourseBanner = useCallback((message: string) => {
    setCourseBanner(message);
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setCourseBanner(null);
      bannerTimerRef.current = null;
    }, 2400);
  }, []);

  const selectStop = useCallback(
    (stopId: StopId, opts?: { preserveEntryId?: string | null }) => {
      const target = orderedStops.find((s) => s.id === stopId);
      if (!target) return;

      setOverlay("none");
      setActiveStopId(stopId);
      setOpenEntryId(opts?.preserveEntryId ?? null);
      setSessionVisitedStops((prev) => {
        if (prev.has(stopId)) return prev;
        const next = new Set(prev);
        next.add(stopId);
        return next;
      });
      setLiveAnnouncement(
        `Stop ${target.sort_order} of ${orderedStops.length}: ${target.region_name} — ${target.title}`,
      );
      showCourseBanner(
        `Setting course for ${target.region_name} — ${target.title}`,
      );

      try {
        window.history.replaceState(null, "", `#${stopId}`);
      } catch {
        // Ignore history restrictions.
      }

      if (soundOn) {
        soundRef.current?.playSail(target.sort_order - 1);
      }
    },
    [orderedStops, showCourseBanner, soundOn],
  );

  const openWholeMap = useCallback(() => {
    setOpenEntryId(null);
    setActiveStopId(null);
    setCourseBanner(null);
    setLiveAnnouncement("Returned to whole map");
    try {
      window.history.replaceState(null, "", window.location.pathname);
    } catch {
      // Ignore history restrictions.
    }
  }, []);

  const openFinale = useCallback(() => {
    setOverlay("finale");
    setLiveAnnouncement("Voyage Finale opened");
    if (soundOn) {
      soundRef.current?.playFinale();
    }
  }, [soundOn]);

  const handleOpenEntry = useCallback(
    (entryId: string, overrideStopId?: StopId) => {
      const stopId = overrideStopId ?? activeStopId;
      if (!stopId) return;

      const entriesForStop = getEntriesForStop(data, stopId);
      const wasStamped = isStopStamped(entriesForStop, seenIds);

      setOpenEntryId(entryId);
      setSessionOpenedIds((prev) => {
        if (prev.has(entryId)) return prev;
        const next = new Set(prev);
        next.add(entryId);
        return next;
      });

      const nextSeen = new Set(seenIds);
      nextSeen.add(entryId);
      setSeenIds(nextSeen);
      if (mountedRef.current) {
        saveSeenIds(nextSeen);
      }

      const nowStamped = isStopStamped(entriesForStop, nextSeen);
      if (!wasStamped && nowStamped) {
        const stop = orderedStops.find((s) => s.id === stopId);
        setLastStampedStopId(stopId);
        setLiveAnnouncement(
          stop
            ? `Passport Stamp earned for ${stop.region_name} — ${stop.title}`
            : "Passport Stamp earned",
        );
        if (soundOn) {
          soundRef.current?.playStamp();
        }
      }
    },
    [activeStopId, data, orderedStops, seenIds, soundOn],
  );

  const goPrevious = useCallback(() => {
    if (!activeStopId) return;
    const idx = orderedStops.findIndex((s) => s.id === activeStopId);
    if (idx <= 0) {
      openWholeMap();
    } else {
      selectStop(orderedStops[idx - 1].id);
    }
  }, [activeStopId, orderedStops, openWholeMap, selectStop]);

  const goNext = useCallback(() => {
    if (!activeStopId) {
      if (orderedStops[0]) selectStop(orderedStops[0].id);
      return;
    }
    const idx = orderedStops.findIndex((s) => s.id === activeStopId);
    if (idx === orderedStops.length - 1) {
      openFinale();
    } else if (idx >= 0) {
      selectStop(orderedStops[idx + 1].id);
    }
  }, [activeStopId, orderedStops, openFinale, selectStop]);

  const handleBeginVoyage = useCallback(() => {
    if (orderedStops[0]) {
      selectStop(orderedStops[0].id);
    } else {
      setOverlay("none");
    }
  }, [orderedStops, selectStop]);

  const handleSailAgain = useCallback(() => {
    const first = orderedStops[0];
    setSessionOpenedIds(new Set());
    if (first) {
      setSessionVisitedStops(new Set([first.id]));
      selectStop(first.id);
    } else {
      setSessionVisitedStops(new Set());
      setOverlay("none");
    }
  }, [orderedStops, selectStop]);

  const toggleTheme = useCallback(() => {
    const next: ResolvedTheme = resolvedTheme === "dark" ? "light" : "dark";
    setResolvedTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors.
    }
    setLiveAnnouncement(`Switched to ${next} theme`);
  }, [resolvedTheme]);

  // Announce search counts politely when query changes.
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setLiveAnnouncement(
      `${searchResults.length} result${searchResults.length === 1 ? "" : "s"} found for ${trimmed}`,
    );
  }, [searchQuery, searchResults.length]);

  // Global keyboard navigation honoring open dialog gate & Escape hierarchy.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // OverlayDialog owns Escape and blocks map navigation behind open dialogs.
      if (overlay !== "none") {
        return;
      }

      const target = event.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (event.key === "Escape") {
        if (openEntryId) {
          event.preventDefault();
          setOpenEntryId(null);
          return;
        }
        if (activeStopId) {
          event.preventDefault();
          openWholeMap();
          return;
        }
        if (searchQuery) {
          event.preventDefault();
          setSearchQuery("");
        }
        return;
      }

      if (isEditable) return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrevious();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    overlay,
    openEntryId,
    activeStopId,
    searchQuery,
    goNext,
    goPrevious,
    openWholeMap,
  ]);

  const activeIndex = activeStopId
    ? orderedStops.findIndex((s) => s.id === activeStopId)
    : -1;
  const safeContactMailto = toSafeMailto(data.profile.socials.email);

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[var(--bg)] text-[var(--ink)]">
      {/* Header */}
      <header className="safe-area-pad relative z-30 border-b border-[var(--line)] bg-[var(--pan)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-4 min-[700px]:flex-nowrap">
          <div className="flex min-w-0 shrink-0 items-center gap-2.5 min-[700px]:shrink">
            <button
              type="button"
              onClick={openWholeMap}
              className="flex shrink-0 items-center gap-2 rounded-md text-left"
              aria-label="Sojourner home — view whole map"
            >
              <SojournerToken
                variant="waymark"
                size={28}
                spinning={false}
                theme={resolvedTheme}
                title="Sojourner Builds waymark"
              />
              <span className="font-[family-name:var(--font-display)] text-lg leading-none text-[var(--ink)]">
                Sojourner
              </span>
            </button>
            <span className="hidden truncate border-l border-[var(--line)] pl-2.5 text-xs text-[var(--mut)] min-[700px]:inline">
              {data.profile.tagline}
            </span>
          </div>

          {/* Search — full-width row 2 on <700px, inline on >=700px */}
          <div className="relative order-last w-full min-[700px]:order-none min-[700px]:ml-auto min-[700px]:w-[180px] min-[700px]:shrink-0 md:w-56">
            <label htmlFor="q" className="sr-only">
              Search Stops and Log Entries
            </label>
            <input
              id="q"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search log..."
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--mut)] focus:border-[var(--brass-stroke)]"
            />

            {searchQuery.trim().length > 0 ? (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--pan)] shadow-lg min-[700px]:left-auto min-[700px]:w-[min(320px,calc(100vw-24px))]">
                <div className="flex items-center justify-between border-b border-[var(--line)] px-3 py-1.5 text-[11px] text-[var(--mut)]">
                  <span>
                    {searchResults.length}{" "}
                    {searchResults.length === 1 ? "result" : "results"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="hover-brass font-semibold text-[var(--ink)]"
                  >
                    Clear
                  </button>
                </div>
                {searchResults.length === 0 ? (
                  <p className="px-3 py-3 text-xs text-[var(--mut)]">
                    No matching Log Entries on the chart.
                  </p>
                ) : (
                  <ul className="max-h-64 overflow-y-auto py-1">
                    {searchResults.map(({ stop, entry }) => (
                      <li key={`${stop.id}-${entry.id}`}>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            selectStop(stop.id, { preserveEntryId: entry.id });
                            handleOpenEntry(entry.id, stop.id);
                          }}
                          className="hover-brass flex w-full flex-col gap-0.5 border-b border-transparent px-3 py-2 text-left last:border-b-0"
                        >
                          <span className="font-mono text-xs font-semibold text-[var(--brass)]">
                            {entry.file_name}
                          </span>
                          <span className="text-xs font-semibold text-[var(--ink)]">
                            {entry.title}
                          </span>
                          <span className="text-[11px] text-[var(--mut)]">
                            {stop.region_name} · {stop.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
              className="hover-brass shrink-0 rounded-md border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)]"
            >
              {resolvedTheme === "dark" ? "Light" : "Dark"}
            </button>

            <Link
              href="/manifest"
              className="hover-brass shrink-0 rounded-md border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--brass)]"
            >
              Manifest
            </Link>
          </div>
        </div>
      </header>

      {/* Main Stage */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <VoyageChart
          ref={chartRef}
          stops={orderedStops}
          activeStopId={activeStopId}
          stampedStopIds={stampedStopIds}
          reducedMotion={prefersReduced}
          onSelectStop={(id) => selectStop(id)}
        />

        {/* Top-left active Stop readout */}
        <div
          className="pointer-events-none absolute left-3 top-3 z-10 max-w-[calc(100%-120px)] rounded-md border border-[var(--line)] bg-[var(--pan)]/90 px-3 py-1.5 text-xs backdrop-blur-sm"
        >
          {activeStop ? (
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: activeStop.color }}
              />
              <span className="truncate font-semibold text-[var(--ink)]">
                Stop {activeStop.sort_order}: {activeStop.region_name}
              </span>
              <span className="hidden truncate text-[var(--mut)] sm:inline">
                {activeStop.title}
              </span>
            </div>
          ) : (
            <span className="font-semibold text-[var(--ink)]">
              Whole chart · {orderedStops.length} Stops
            </span>
          )}
        </div>

        {/* Polite screen-reader announcer */}
        <div aria-live="polite" className="sr-only">
          {liveAnnouncement}
        </div>

        {/* Course Banner */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-[68px] z-20 flex justify-center px-3"
        >
          <AnimatePresence>
            {courseBanner ? (
              <motion.div
                key={courseBanner}
                initial={
                  prefersReduced
                    ? { opacity: 0 }
                    : { opacity: 0, transform: "translateY(-6px)" }
                }
                animate={
                  prefersReduced
                    ? { opacity: 1 }
                    : { opacity: 1, transform: "translateY(0px)" }
                }
                exit={
                  prefersReduced
                    ? { opacity: 0 }
                    : { opacity: 0, transform: "translateY(-6px)" }
                }
                transition={{ duration: 0.22, ease: EASE_OUT }}
                className="rounded-full border border-[var(--brass-stroke)] bg-[var(--pan)]/95 px-4 py-1 text-xs font-semibold text-[var(--brass)] shadow-sm backdrop-blur-sm"
              >
                {courseBanner}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {/* Top-right Sound Toggle */}
        <button
          type="button"
          aria-pressed={soundOn}
          onClick={() => {
            const next = !soundOn;
            setSoundOn(next);
            if (next) {
              soundRef.current?.playSail(Math.max(0, activeIndex));
            }
          }}
          className="hover-brass absolute right-3 top-3 z-10 rounded-md border border-[var(--line)] bg-[var(--pan)]/90 px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] backdrop-blur-sm"
        >
          {soundOn ? "Sound on" : "Sound off"}
        </button>

        {/* Bottom-left Zoom Controls (hidden < 700px) */}
        <div
          className="absolute bottom-3 left-3 z-10 hidden items-center gap-1 rounded-md border border-[var(--line)] bg-[var(--pan)]/90 p-1 backdrop-blur-sm min-[700px]:flex"
          aria-label="Chart zoom controls"
        >
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => chartRef.current?.zoomBy(1.25)}
            className="hover-brass flex h-7 w-7 items-center justify-center rounded border border-transparent text-sm font-semibold text-[var(--ink)]"
          >
            +
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => chartRef.current?.zoomBy(0.8)}
            className="hover-brass flex h-7 w-7 items-center justify-center rounded border border-transparent text-sm font-semibold text-[var(--ink)]"
          >
            −
          </button>
          <button
            type="button"
            onClick={openWholeMap}
            className="hover-brass rounded border border-transparent px-2 py-1 text-xs font-semibold text-[var(--ink)]"
          >
            Whole map
          </button>
        </div>

        {/* Detail Panel / Bottom Sheet */}
        <DetailPanel
          stop={activeStop}
          entries={activeEntries}
          openEntryId={openEntryId}
          seenIds={seenIds}
          profile={data.profile}
          reducedMotion={prefersReduced}
          onOpenEntry={(entryId) => handleOpenEntry(entryId)}
          onCloseEntry={() => setOpenEntryId(null)}
          onClosePanel={openWholeMap}
          onNextStop={goNext}
          isLastStop={activeIndex === orderedStops.length - 1}
        />
      </main>

      {/* Footer Stop Bar */}
      <StopBar
        stops={orderedStops}
        activeStopId={activeStopId}
        stampedStopIds={stampedStopIds}
        lastStampedStopId={lastStampedStopId}
        stampsCount={stampsCount}
        reducedMotion={prefersReduced}
        onSelectStop={(id) => selectStop(id)}
        onPrevious={goPrevious}
        onNext={goNext}
      />

      {/* Intro Dialog */}
      <OverlayDialog
        open={overlay === "intro"}
        onClose={() => setOverlay("none")}
        subtitle={data.profile.full_name}
        title="The Sojourner's Log"
        reducedMotion={prefersReduced}
      >
        <div className="space-y-4 text-sm leading-relaxed text-[var(--ink)]">
          <p>
            An interactive world-chart voyage across {orderedStops.length}{" "}
            Stops — from home port in Lagos through product engineering,
            writing, research, experience, the Ideas Lab, and a final note.
          </p>
          <p className="text-[var(--mut)]">
            Open every Log Entry docked at a Stop to earn its Passport Stamp.
            Pan and zoom freely, search at any time, or use your arrow keys to
            sail chapter by chapter.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleBeginVoyage}
              className="hover-brass-fill rounded-md border border-[var(--brass-stroke)] bg-[var(--brass)] px-4 py-2 text-xs font-semibold text-[var(--pan)]"
            >
              Begin the voyage
            </button>
            <button
              type="button"
              onClick={() => setOverlay("none")}
              className="hover-brass rounded-md border border-[var(--line)] bg-[var(--bg)] px-4 py-2 text-xs font-semibold text-[var(--ink)]"
            >
              Explore the map freely
            </button>
          </div>
        </div>
      </OverlayDialog>

      {/* Voyage Finale Dialog */}
      <OverlayDialog
        open={overlay === "finale"}
        onClose={() => setOverlay("none")}
        subtitle="Voyage Finale"
        title={
          finaleSummary.followedAllChapters
            ? "You sailed all seven Stops"
            : "Chart paused — here is where you sailed"
        }
        reducedMotion={prefersReduced}
      >
        <div className="space-y-4 text-sm leading-relaxed text-[var(--ink)]">
          <p>
            {finaleSummary.followedAllChapters
              ? "Every chapter on the chart appeared on your route during this visit."
              : "You reached the far edge of the map without stepping through every Stop during this visit. Your session totals below reflect only what you opened right now."}
          </p>

          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)]/70 p-3">
              <dt className="text-[11px] text-[var(--mut)]">This visit</dt>
              <dd className="mt-0.5 text-sm font-semibold text-[var(--ink)]">
                {finaleSummary.sessionStopsVisited} of {finaleSummary.totalStops}{" "}
                Stops visited
              </dd>
            </div>
            <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)]/70 p-3">
              <dt className="text-[11px] text-[var(--mut)]">This visit</dt>
              <dd className="mt-0.5 text-sm font-semibold text-[var(--ink)]">
                {finaleSummary.sessionFilesOpened} Log Entries opened
              </dd>
            </div>
            <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)]/70 p-3">
              <dt className="text-[11px] text-[var(--mut)]">Across visits</dt>
              <dd className="mt-0.5 text-sm font-semibold text-[var(--brass)]">
                {finaleSummary.totalStamps} of {finaleSummary.totalStops}{" "}
                Passport Stamps
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            {safeContactMailto ? (
              <a
                href={safeContactMailto}
                className="hover-brass-fill rounded-md border border-[var(--brass-stroke)] bg-[var(--brass)] px-3.5 py-2 text-xs font-semibold text-[var(--pan)]"
              >
                Get in touch
              </a>
            ) : null}
            <Link
              href="/manifest"
              className="hover-brass rounded-md border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)]"
            >
              View Ship&apos;s Manifest
            </Link>
            <button
              type="button"
              onClick={handleSailAgain}
              className="hover-brass rounded-md border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)]"
            >
              Sail again
            </button>
            <button
              type="button"
              onClick={() => setOverlay("none")}
              className="hover-brass rounded-md border border-transparent px-3 py-2 text-xs font-semibold text-[var(--mut)]"
            >
              Stay on the map
            </button>
          </div>
        </div>
      </OverlayDialog>
    </div>
  );
}
