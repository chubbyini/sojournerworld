"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="hover-brass-fill inline-flex items-center gap-1.5 rounded-md border border-[var(--brass-stroke)] bg-[var(--brass)] px-3.5 py-1.5 text-xs font-semibold text-[var(--pan)]"
    >
      Print / Save PDF
    </button>
  );
}
