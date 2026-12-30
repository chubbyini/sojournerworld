"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import type { Stop, StopId } from "@/domain/types";
import { pickBadgeGlyphColor } from "./badge-contrast";

interface StopBarProps {
  stops: Stop[];
  activeStopId: StopId | null;
  stampedStopIds: ReadonlySet<StopId>;
  lastStampedStopId: StopId | null;
  stampsCount: number;
  reducedMotion: boolean;
  onSelectStop: (stopId: StopId) => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function StopBar({
  stops,
  activeStopId,
  stampedStopIds,
  lastStampedStopId,
  stampsCount,
  reducedMotion,
  onSelectStop,
  onPrevious,
  onNext,
}: StopBarProps) {
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const orderedStops = [...stops].sort((a, b) => a.sort_order - b.sort_order);
  const activeIndex = activeStopId
    ? orderedStops.findIndex((s) => s.id === activeStopId)
    : -1;
  const activeStopKey = activeIndex >= 0 ? orderedStops[activeIndex]?.id : null;

  useEffect(() => {
    if (activeIndex < 0 || !activeStopKey) return;
    buttonRefs.current[activeStopKey]?.scrollIntoView?.({
      behavior: reducedMotion ? "auto" : "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [activeIndex, activeStopKey, reducedMotion]);
  const isLastStop = activeIndex === orderedStops.length - 1;
  const nextLabel =
    activeIndex === -1
      ? "Start the voyage"
      : isLastStop
        ? "Finish voyage"
        : "Next stop";

  return (
    <footer className="safe-area-pad relative z-30 border-t border-[var(--line)] bg-[var(--pan)]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevious}
            disabled={activeIndex === -1}
            className="hover-brass rounded-md border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-40 sm:px-3"
          >
            Previous
          </button>
          <span className="hidden text-xs text-[var(--mut)] md:inline">
            {stampsCount} of {orderedStops.length} passport stamps
          </span>
        </div>

        <nav
          aria-label="Voyage stops"
          className="scrollbar-none flex min-w-0 flex-1 items-center justify-start gap-1 overflow-x-auto px-1 sm:justify-center"
        >
          {orderedStops.map((stop) => {
            const isActive = stop.id === activeStopId;
            const isStamped = stampedStopIds.has(stop.id);
            const justStamped = isStamped && lastStampedStopId === stop.id;

            return (
              <button
                key={stop.id}
                ref={(el) => {
                  buttonRefs.current[stop.id] = el;
                }}
                type="button"
                aria-current={isActive ? "step" : undefined}
                aria-label={`${stop.sort_order}. ${stop.title}${isStamped ? ", stamped" : ""}`}
                onClick={() => onSelectStop(stop.id)}
                className={`hover-brass relative flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1.5 text-xs transition-colors ${
                  isActive
                    ? "border-[var(--brass-stroke)] bg-[var(--bg)] text-[var(--ink)]"
                    : "border-transparent text-[var(--mut)]"
                }`}
              >
                {isActive ? (
                  <motion.span
                    layoutId="active-stop-indicator"
                    aria-hidden="true"
                    className="absolute inset-x-1 -top-[1px] h-[2px] rounded-full bg-[var(--brass)]"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 34 }
                    }
                  />
                ) : null}

                <motion.span
                  key={justStamped ? `${stop.id}-stamped` : stop.id}
                  initial={
                    justStamped && !reducedMotion
                      ? { transform: "scale(1.18)" }
                      : false
                  }
                  animate={{ transform: "scale(1)" }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { type: "spring", duration: 0.42, bounce: 0.22 }
                  }
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold"
                  style={{
                    backgroundColor: isStamped || isActive ? stop.color : "transparent",
                    border: `1.5px solid ${stop.color}`,
                    color:
                      isStamped || isActive
                        ? pickBadgeGlyphColor(stop.color)
                        : "var(--ink)",
                  }}
                >
                  {isStamped ? "✓" : stop.sort_order}
                </motion.span>
                <span className="hidden max-w-[92px] truncate lg:inline">
                  {stop.title}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--mut)] md:hidden">
            {stampsCount}/{orderedStops.length}
          </span>
          <button
            type="button"
            onClick={onNext}
            className="hover-brass-fill shrink-0 rounded-md border border-[var(--brass-stroke)] bg-[var(--brass)] px-3 py-1.5 text-xs font-semibold text-[var(--pan)] sm:px-3.5"
          >
            {nextLabel}
          </button>
        </div>
      </div>
    </footer>
  );
}
