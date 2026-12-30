"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "motion/react";
import type {
  ProfileSettings,
  Stop,
  VoyageEntryView,
} from "@/domain/types";
import { VIRTUAL_CONTACT_ID, isStopStamped } from "@/domain/voyage";
import { pickBadgeGlyphColor } from "./badge-contrast";
import { toSafeHref, toSafeMailto } from "./safe-href";

interface DetailPanelProps {
  stop: Stop | null;
  entries: VoyageEntryView[];
  openEntryId: string | null;
  seenIds: ReadonlySet<string>;
  profile: ProfileSettings;
  reducedMotion: boolean;
  onOpenEntry: (entryId: string) => void;
  onCloseEntry: () => void;
  onClosePanel: () => void;
  onNextStop: () => void;
  isLastStop: boolean;
}

const EASE_DRAWER: [number, number, number, number] = [0.32, 0.72, 0, 1];
const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const GENERIC_GITHUB_ROOT = /^https?:\/\/(www\.)?github\.com\/chubbyini\/?$/i;

function useTypewriter(text: string, reducedMotion: boolean): string {
  const [count, setCount] = useState(reducedMotion ? text.length : 0);

  useEffect(() => {
    if (reducedMotion) {
      setCount(text.length);
      return;
    }

    setCount(0);
    let current = 0;
    const step = 2;
    const id = window.setInterval(() => {
      current += step;
      if (current >= text.length) {
        setCount(text.length);
        window.clearInterval(id);
      } else {
        setCount(current);
      }
    }, 18);

    return () => window.clearInterval(id);
  }, [text, reducedMotion]);

  return reducedMotion ? text : text.slice(0, count);
}

function EntryRowButton({
  entry,
  index,
  isSeen,
  accentColor,
  reducedMotion,
  onSelect,
}: {
  entry: VoyageEntryView;
  index: number;
  isSeen: boolean;
  accentColor: string;
  reducedMotion: boolean;
  onSelect: () => void;
}) {
  return (
    <motion.li
      initial={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, transform: "translateY(6px)" }
      }
      animate={
        reducedMotion
          ? { opacity: 1 }
          : { opacity: 1, transform: "translateY(0px)" }
      }
      transition={{
        duration: reducedMotion ? 0.12 : 0.22,
        delay: reducedMotion ? 0 : Math.min(index * 0.035, 0.28),
        ease: EASE_OUT,
      }}
    >
      <button
        type="button"
        onClick={onSelect}
        className="voyage-entry-row flex w-full items-start justify-between gap-3 rounded-lg border border-[var(--line)] bg-[var(--bg)]/60 px-3 py-2.5 text-left"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-mono text-xs font-semibold text-[var(--brass)]">
              {entry.file_name}
            </span>
            {entry.period_label ? (
              <span className="text-[11px] text-[var(--mut)]">
                {entry.period_label}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-sm font-semibold leading-snug text-[var(--ink)]">
            {entry.title}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--mut)]">
            {entry.subtitle}
          </p>
        </div>
        <span
          aria-label={isSeen ? "Opened" : "Unread"}
          className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold"
          style={{
            border: `1.5px solid ${isSeen ? accentColor : "var(--line)"}`,
            backgroundColor: isSeen ? accentColor : "transparent",
            color: isSeen ? pickBadgeGlyphColor(accentColor) : "var(--mut)",
          }}
        >
          {isSeen ? "✓" : ""}
        </span>
      </button>
    </motion.li>
  );
}

export function DetailPanel({
  stop,
  entries,
  openEntryId,
  seenIds,
  profile,
  reducedMotion,
  onOpenEntry,
  onCloseEntry,
  onClosePanel,
  onNextStop,
  isLastStop,
}: DetailPanelProps) {
  const [isMobile, setIsMobile] = useState(false);
  const dragControls = useDragControls();

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(max-width: 699px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  const narration = useTypewriter(stop?.narration ?? "", reducedMotion);
  const openEntry = openEntryId
    ? entries.find((e) => e.id === openEntryId) ?? null
    : null;
  const stamped = stop ? isStopStamped(entries, seenIds) : false;

  const openIndex = openEntry
    ? entries.findIndex((e) => e.id === openEntry.id)
    : -1;
  const nextEntry =
    openIndex >= 0 && openIndex < entries.length - 1
      ? entries[openIndex + 1]
      : null;

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    if (info.offset.y > 90 || info.velocity.y > 480) {
      onClosePanel();
    }
  };

  const safeLiveHref = openEntry ? toSafeHref(openEntry.live_url) : null;
  const safeRepoHref = openEntry ? toSafeHref(openEntry.repo_url) : null;
  const hasValidPublicRepo = Boolean(
    openEntry &&
      openEntry.repo_visibility === "public" &&
      safeRepoHref &&
      !GENERIC_GITHUB_ROOT.test(safeRepoHref),
  );
  const safeMailtoHref = toSafeMailto(profile.socials.email);
  const safeSocialLinks = [
    { label: "GitHub", href: toSafeHref(profile.socials.github) },
    { label: "LinkedIn", href: toSafeHref(profile.socials.linkedin) },
    { label: "Medium", href: toSafeHref(profile.socials.medium) },
    { label: "Dev.to", href: toSafeHref(profile.socials.devto) },
  ].filter((item): item is { label: string; href: string } => Boolean(item.href));

  const isExperienceStop = stop?.id === "oceania";
  const experienceEntries = isExperienceStop
    ? entries.filter((e) => e.kind === "experience")
    : [];
  const educationEntries = isExperienceStop
    ? entries.filter((e) => e.kind === "education")
    : [];
  const otherOceaniaEntries = isExperienceStop
    ? entries.filter((e) => e.kind !== "experience" && e.kind !== "education")
    : [];

  return (
    <AnimatePresence mode="wait">
      {stop ? (
        <motion.aside
          key="detail-panel"
          role="complementary"
          aria-label={stop.title}
          drag={isMobile && !reducedMotion ? "y" : false}
          dragListener={false}
          dragControls={dragControls}
          dragConstraints={{ top: 0, bottom: 320 }}
          dragElastic={{ top: 0.05, bottom: 0.35 }}
          onDragEnd={handleDragEnd}
          initial={
            reducedMotion
              ? { opacity: 0 }
              : isMobile
                ? { opacity: 0, transform: "translateY(40px)" }
                : { opacity: 0, transform: "translateX(24px)" }
          }
          animate={
            reducedMotion
              ? { opacity: 1 }
              : { opacity: 1, transform: "translate3d(0px, 0px, 0px)" }
          }
          exit={
            reducedMotion
              ? { opacity: 0 }
              : isMobile
                ? { opacity: 0, transform: "translateY(48px)" }
                : { opacity: 0, transform: "translateX(24px)" }
          }
          transition={
            isMobile && !reducedMotion
              ? { type: "spring", duration: 0.45, bounce: 0.15 }
              : { duration: reducedMotion ? 0.15 : 0.28, ease: EASE_DRAWER }
          }
          className="voyage-panel flex flex-col overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--pan)]/96 text-[var(--ink)] shadow-lg backdrop-blur-sm"
        >
          {/* Mobile drag handle */}
          <div
            className="voyage-sheet-handle shrink-0 cursor-grab touch-none items-center justify-center pt-2 pb-1 active:cursor-grabbing"
            onPointerDown={(e) => {
              if (isMobile && !reducedMotion) {
                dragControls.start(e);
              }
            }}
          >
            <span className="h-1 w-10 rounded-full bg-[var(--line)]" />
          </div>

          {/* Panel header */}
          <div
            className="flex shrink-0 items-start justify-between gap-2 border-b border-[var(--line)] px-4 py-3"
            style={{ borderTop: `3px solid ${stop.color}` }}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--mut)]">
                <span className="font-semibold text-[var(--ink)]">
                  Stop {stop.sort_order} · {stop.region_name}
                </span>
                {stamped ? (
                  <motion.span
                    key={`${stop.id}-panel-stamped`}
                    initial={
                      reducedMotion
                        ? false
                        : { transform: "scale(1.18)" }
                    }
                    animate={{ transform: "scale(1)" }}
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: "spring", duration: 0.4, bounce: 0.22 }
                    }
                    className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: stop.color,
                      color: pickBadgeGlyphColor(stop.color),
                    }}
                  >
                    ✓ Stamped
                  </motion.span>
                ) : null}
              </div>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl leading-snug text-[var(--ink)]">
                {stop.headline}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClosePanel}
              aria-label="Close panel and return to whole map"
              className="hover-brass shrink-0 rounded-md border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-xs font-semibold text-[var(--ink)]"
            >
              Close
            </button>
          </div>

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <AnimatePresence mode="wait">
              {openEntry ? (
                <motion.div
                  key={openEntry.id}
                  initial={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, transform: "translateY(8px)" }
                  }
                  animate={
                    reducedMotion
                      ? { opacity: 1 }
                      : { opacity: 1, transform: "translateY(0px)" }
                  }
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, transform: "translateY(-4px)" }
                  }
                  transition={{ duration: reducedMotion ? 0.08 : 0.14, ease: EASE_OUT }}
                  className="space-y-4"
                >
                  <button
                    type="button"
                    onClick={onCloseEntry}
                    className="hover-brass inline-flex items-center gap-1 rounded-md border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)]"
                  >
                    ← Back to stop
                  </button>

                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--mut)]">
                      <span className="font-mono font-semibold text-[var(--brass)]">
                        {openEntry.file_name}
                      </span>
                      {openEntry.period_label ? (
                        <span>{openEntry.period_label}</span>
                      ) : null}
                      {openEntry.platform ? (
                        <span className="rounded border border-[var(--line)] px-1.5 py-0.5 text-[11px]">
                          {openEntry.platform}
                        </span>
                      ) : null}
                    </div>
                    <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-xl leading-snug text-[var(--ink)]">
                      {openEntry.title}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--mut)]">
                      {openEntry.subtitle}
                    </p>
                  </div>

                  <div className="space-y-3 text-sm leading-relaxed text-[var(--ink)]">
                    {openEntry.body_paragraphs.map((paragraph, i) => (
                      <p key={i} className="max-w-[70ch]">
                        {paragraph}
                      </p>
                    ))}
                  </div>

                  {openEntry.metrics.length > 0 ? (
                    <dl className="grid grid-cols-2 gap-2">
                      {openEntry.metrics.map((metric) => (
                        <div
                          key={`${metric.label}-${metric.value}`}
                          className="rounded-lg border border-[var(--line)] bg-[var(--bg)]/70 px-3 py-2"
                        >
                          <dt className="text-[11px] text-[var(--mut)]">
                            {metric.label}
                          </dt>
                          <dd className="text-sm font-semibold text-[var(--ink)]">
                            {metric.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}

                  {openEntry.tags.length > 0 ? (
                    <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
                      {openEntry.tags.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-full border border-[var(--line)] bg-[var(--bg)]/60 px-2.5 py-0.5 text-xs text-[var(--mut)]"
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {/* Action links */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {safeLiveHref ? (
                      <a
                        href={safeLiveHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover-brass-fill inline-flex items-center rounded-md border border-[var(--brass-stroke)] bg-[var(--brass)] px-3 py-1.5 text-xs font-semibold text-[var(--pan)]"
                      >
                        Open live link ↗
                      </a>
                    ) : null}

                    {hasValidPublicRepo && safeRepoHref ? (
                      <a
                        href={safeRepoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover-brass inline-flex items-center rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]"
                      >
                        Public repo ↗
                      </a>
                    ) : openEntry.repo_visibility === "private" ? (
                      <span className="inline-flex items-center rounded-md border border-[var(--line)] bg-[var(--bg)]/60 px-2.5 py-1.5 text-xs font-semibold text-[var(--mut)]">
                        Private repo
                      </span>
                    ) : null}
                  </div>

                  {/* Virtual Stop 7 contact links */}
                  {openEntry.id === VIRTUAL_CONTACT_ID ? (
                    <div className="space-y-2 rounded-lg border border-[var(--line)] bg-[var(--bg)]/60 p-3">
                      <p className="text-xs font-semibold text-[var(--ink)]">
                        Verified channels
                      </p>
                      <div className="flex flex-wrap gap-2 text-xs">
                        {safeMailtoHref ? (
                          <a
                            href={safeMailtoHref}
                            className="hover-brass rounded border border-[var(--line)] bg-[var(--pan)] px-2.5 py-1 font-semibold text-[var(--brass)]"
                          >
                            Email
                          </a>
                        ) : null}
                        {safeSocialLinks.map((social) => (
                          <a
                            key={social.label}
                            href={social.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover-brass rounded border border-[var(--line)] bg-[var(--pan)] px-2.5 py-1 font-semibold text-[var(--ink)]"
                          >
                            {social.label}
                          </a>
                        ))}
                      </div>
                      <div className="pt-1">
                        <Link
                          href="/manifest"
                          className="hover-brass text-xs font-semibold text-[var(--brass)] underline underline-offset-4"
                        >
                          View Ship&apos;s Manifest →
                        </Link>
                      </div>
                    </div>
                  ) : null}

                  <div className="border-t border-[var(--line)] pt-3">
                    {nextEntry ? (
                      <button
                        type="button"
                        onClick={() => onOpenEntry(nextEntry.id)}
                        className="hover-brass w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-left text-xs font-semibold text-[var(--ink)]"
                      >
                        Next entry: {nextEntry.file_name} →
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onNextStop}
                        className="hover-brass w-full rounded-md border border-[var(--brass-stroke)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--brass)]"
                      >
                        {isLastStop
                          ? "Open Voyage Finale →"
                          : "Sail to next stop →"}
                      </button>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={`${stop.id}-list`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.1, ease: EASE_OUT }}
                  className="space-y-4"
                >
                  <p className="font-[family-name:var(--font-display)] text-[15px] leading-[1.6] text-[var(--ink)]">
                    {narration}
                  </p>

                  {isExperienceStop ? (
                    <div className="space-y-4">
                      {experienceEntries.length > 0 ? (
                        <section className="space-y-2">
                          <h3 className="text-xs font-semibold text-[var(--mut)]">
                            Experience
                          </h3>
                          <ul className="space-y-2">
                            {experienceEntries.map((entry, idx) => (
                              <EntryRowButton
                                key={entry.id}
                                entry={entry}
                                index={idx}
                                isSeen={seenIds.has(entry.id)}
                                accentColor={stop.color}
                                reducedMotion={reducedMotion}
                                onSelect={() => onOpenEntry(entry.id)}
                              />
                            ))}
                          </ul>
                        </section>
                      ) : null}

                      {educationEntries.length > 0 ? (
                        <section className="space-y-2">
                          <h3 className="text-xs font-semibold text-[var(--mut)]">
                            Education
                          </h3>
                          <ul className="space-y-2">
                            {educationEntries.map((entry, idx) => (
                              <EntryRowButton
                                key={entry.id}
                                entry={entry}
                                index={experienceEntries.length + idx}
                                isSeen={seenIds.has(entry.id)}
                                accentColor={stop.color}
                                reducedMotion={reducedMotion}
                                onSelect={() => onOpenEntry(entry.id)}
                              />
                            ))}
                          </ul>
                        </section>
                      ) : null}

                      {otherOceaniaEntries.length > 0 ? (
                        <ul className="space-y-2">
                          {otherOceaniaEntries.map((entry, idx) => (
                            <EntryRowButton
                              key={entry.id}
                              entry={entry}
                              index={
                                experienceEntries.length +
                                educationEntries.length +
                                idx
                              }
                              isSeen={seenIds.has(entry.id)}
                              accentColor={stop.color}
                              reducedMotion={reducedMotion}
                              onSelect={() => onOpenEntry(entry.id)}
                            />
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ) : (
                    <section className="space-y-2">
                      <h3 className="text-xs font-semibold text-[var(--mut)]">
                        Docked Log Entries ({entries.length})
                      </h3>
                      <ul className="space-y-2">
                        {entries.map((entry, idx) => (
                          <EntryRowButton
                            key={entry.id}
                            entry={entry}
                            index={idx}
                            isSeen={seenIds.has(entry.id)}
                            accentColor={stop.color}
                            reducedMotion={reducedMotion}
                            onSelect={() => onOpenEntry(entry.id)}
                          />
                        ))}
                      </ul>
                    </section>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
