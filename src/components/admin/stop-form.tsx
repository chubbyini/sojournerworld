"use client";

import { useState, type FormEvent } from "react";
import { stopUpdateSchema } from "@/domain/schemas";
import type { Stop } from "@/domain/types";
import { updateStopAction } from "@/app/admin/actions";

interface StopFormProps {
  stop: Stop;
}

const INPUT_CLASS =
  "mt-1.5 min-h-[44px] w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]";
const LABEL_CLASS = "block text-sm font-semibold text-[var(--ink)]";
const ERROR_CLASS = "mt-1 text-xs font-medium text-[var(--danger)]";

export function StopForm({ stop }: StopFormProps) {
  const [title, setTitle] = useState(stop.title);
  const [regionName, setRegionName] = useState(stop.region_name);
  const [headline, setHeadline] = useState(stop.headline);
  const [narration, setNarration] = useState(stop.narration);
  const [color, setColor] = useState(stop.color);
  const [longitude, setLongitude] = useState(String(stop.longitude));
  const [latitude, setLatitude] = useState(String(stop.latitude));
  const [sortOrder, setSortOrder] = useState(String(stop.sort_order));

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setSaved(false);

    const parsed = stopUpdateSchema.safeParse({
      id: stop.id,
      title,
      region_name: regionName,
      headline,
      narration,
      color,
      longitude: longitude.trim() === "" ? Number.NaN : Number(longitude),
      latitude: latitude.trim() === "" ? Number.NaN : Number(latitude),
      sort_order: sortOrder.trim() === "" ? Number.NaN : Number(sortOrder),
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "form";
        if (!nextErrors[key]) {
          nextErrors[key] =
            issue.path.length > 0
              ? `${issue.path.join(".")}: ${issue.message}`
              : issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setFormError(
        Object.values(nextErrors)[0] ??
          "Fix the highlighted Stop fields before saving.",
      );
      return;
    }

    setSaving(true);
    try {
      const result = await updateStopAction(parsed.data);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      setSaved(true);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save Stop.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-[var(--line)] bg-[var(--pan)] p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
        <div className="flex items-center gap-3">
          <span
            className="h-4 w-4 shrink-0 rounded-full border border-[var(--line)]"
            style={{ backgroundColor: color }}
            aria-hidden="true"
          />
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-xl text-[var(--ink)]">
              {stop.title}
            </h2>
            <p className="font-mono text-xs text-[var(--mut)]">{stop.id}</p>
          </div>
        </div>
        <span className="rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 font-mono text-xs text-[var(--mut)]">
          Order {sortOrder}
        </span>
      </div>

      {formError ? (
        <div
          role="alert"
          className="mt-4 rounded-md border border-[var(--danger)]/50 bg-[var(--danger)]/10 px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {formError}
        </div>
      ) : null}

      {saved ? (
        <div
          role="status"
          className="mt-4 rounded-md border border-[var(--brass-stroke)]/50 bg-[var(--brass)]/10 px-3.5 py-2.5 text-sm text-[var(--ink)]"
        >
          Saved {title}.
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`stop-title-${stop.id}`} className={LABEL_CLASS}>
            Title
          </label>
          <input
            id={`stop-title-${stop.id}`}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-invalid={Boolean(fieldErrors.title)}
            className={INPUT_CLASS}
          />
          {fieldErrors.title ? (
            <p className={ERROR_CLASS}>{fieldErrors.title}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor={`stop-region-${stop.id}`} className={LABEL_CLASS}>
            Region name
          </label>
          <input
            id={`stop-region-${stop.id}`}
            type="text"
            value={regionName}
            onChange={(e) => setRegionName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.region_name)}
            className={INPUT_CLASS}
          />
          {fieldErrors.region_name ? (
            <p className={ERROR_CLASS}>{fieldErrors.region_name}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor={`stop-headline-${stop.id}`} className={LABEL_CLASS}>
          Headline
        </label>
        <input
          id={`stop-headline-${stop.id}`}
          type="text"
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          aria-invalid={Boolean(fieldErrors.headline)}
          className={INPUT_CLASS}
        />
        {fieldErrors.headline ? (
          <p className={ERROR_CLASS}>{fieldErrors.headline}</p>
        ) : null}
      </div>

      <div className="mt-4">
        <label htmlFor={`stop-narration-${stop.id}`} className={LABEL_CLASS}>
          Narration
        </label>
        <textarea
          id={`stop-narration-${stop.id}`}
          rows={3}
          value={narration}
          onChange={(e) => setNarration(e.target.value)}
          aria-invalid={Boolean(fieldErrors.narration)}
          className="mt-1.5 w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm leading-relaxed text-[var(--ink)]"
        />
        {fieldErrors.narration ? (
          <p className={ERROR_CLASS}>{fieldErrors.narration}</p>
        ) : null}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-4">
        <div>
          <label htmlFor={`stop-color-${stop.id}`} className={LABEL_CLASS}>
            Accent hex
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              type="color"
              aria-label={`${stop.title} color picker`}
              value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : "#734e0d"}
              onChange={(e) => setColor(e.target.value)}
              className="h-[44px] w-12 shrink-0 cursor-pointer rounded border border-[var(--line)] bg-[var(--bg)] p-1"
            />
            <input
              id={`stop-color-${stop.id}`}
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              aria-invalid={Boolean(fieldErrors.color)}
              className="min-h-[44px] w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 font-mono text-xs text-[var(--ink)]"
            />
          </div>
          {fieldErrors.color ? (
            <p className={ERROR_CLASS}>{fieldErrors.color}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor={`stop-lng-${stop.id}`} className={LABEL_CLASS}>
            Longitude
          </label>
          <input
            id={`stop-lng-${stop.id}`}
            type="number"
            step="any"
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
            aria-invalid={Boolean(fieldErrors.longitude)}
            className={INPUT_CLASS}
          />
          {fieldErrors.longitude ? (
            <p className={ERROR_CLASS}>{fieldErrors.longitude}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor={`stop-lat-${stop.id}`} className={LABEL_CLASS}>
            Latitude
          </label>
          <input
            id={`stop-lat-${stop.id}`}
            type="number"
            step="any"
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
            aria-invalid={Boolean(fieldErrors.latitude)}
            className={INPUT_CLASS}
          />
          {fieldErrors.latitude ? (
            <p className={ERROR_CLASS}>{fieldErrors.latitude}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor={`stop-order-${stop.id}`} className={LABEL_CLASS}>
            Sort order
          </label>
          <input
            id={`stop-order-${stop.id}`}
            type="number"
            step={1}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            aria-invalid={Boolean(fieldErrors.sort_order)}
            className={INPUT_CLASS}
          />
          {fieldErrors.sort_order ? (
            <p className={ERROR_CLASS}>{fieldErrors.sort_order}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-5 flex justify-end border-t border-[var(--line)] pt-4">
        <button
          type="submit"
          disabled={saving}
          className="hover-brass-fill inline-flex min-h-[44px] cursor-pointer items-center rounded-md bg-[var(--brass)] px-5 text-sm font-semibold text-[var(--pan)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save stop"}
        </button>
      </div>
    </form>
  );
}
