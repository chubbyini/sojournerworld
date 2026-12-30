"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { entryInputSchema } from "@/domain/schemas";
import type {
  EntryKind,
  LogEntry,
  MetricItem,
  RepoVisibility,
  Stop,
  StopId,
} from "@/domain/types";

export type FormActionResult =
  | { ok: true }
  | { ok: false; error: string }
  | void;

export interface EntryFormProps {
  stops: Stop[];
  initialEntry?: LogEntry;
  defaultKind?: EntryKind;
  defaultStopId?: StopId;
  onSubmit: (entry: LogEntry) => Promise<FormActionResult> | FormActionResult;
  onDelete?: (id: string) => Promise<FormActionResult> | FormActionResult;
  cancelHref?: string;
}

const ENTRY_KINDS: Array<{ value: EntryKind; label: string }> = [
  { value: "project", label: "Project" },
  { value: "essay", label: "Essay" },
  { value: "paper", label: "Paper" },
  { value: "experience", label: "Experience" },
  { value: "education", label: "Education" },
  { value: "idea", label: "Idea" },
];

const REPO_VISIBILITIES: Array<{ value: RepoVisibility; label: string }> = [
  { value: "none", label: "None" },
  { value: "private", label: "Private" },
  { value: "public", label: "Public" },
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function splitParagraphs(raw: string): string[] {
  return raw
    .split(/\r?\n\s*\r?\n/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function splitTags(raw: string): string[] {
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

const INPUT_CLASS =
  "mt-1.5 min-h-[44px] w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]";
const LABEL_CLASS = "block text-sm font-semibold text-[var(--ink)]";
const ERROR_CLASS = "mt-1 text-xs font-medium text-[var(--danger)]";

export function EntryForm({
  stops,
  initialEntry,
  defaultKind,
  defaultStopId,
  onSubmit,
  onDelete,
  cancelHref = "/admin/entries",
}: EntryFormProps) {
  const isEditing = Boolean(initialEntry);
  const initialStopId: StopId =
    initialEntry?.stop_id ?? defaultStopId ?? stops[0]?.id ?? "africa";
  const initialKind: EntryKind = initialEntry?.kind ?? defaultKind ?? "project";

  const [stopId, setStopId] = useState<StopId>(initialStopId);
  const [kind, setKind] = useState<EntryKind>(initialKind);
  const [id, setId] = useState(initialEntry?.id ?? "");
  const [idTouched, setIdTouched] = useState(isEditing);
  const [fileName, setFileName] = useState(initialEntry?.file_name ?? "");
  const [title, setTitle] = useState(initialEntry?.title ?? "");
  const [subtitle, setSubtitle] = useState(initialEntry?.subtitle ?? "");
  const [bodyText, setBodyText] = useState(
    (initialEntry?.body_paragraphs ?? []).join("\n\n"),
  );
  const [metrics, setMetrics] = useState<MetricItem[]>(
    initialEntry?.metrics ? initialEntry.metrics.map((m) => ({ ...m })) : [],
  );
  const [tagsText, setTagsText] = useState(
    (initialEntry?.tags ?? []).join(", "),
  );
  const [periodLabel, setPeriodLabel] = useState(
    initialEntry?.period_label ?? "",
  );
  const [platform, setPlatform] = useState(initialEntry?.platform ?? "");
  const [liveUrl, setLiveUrl] = useState(initialEntry?.live_url ?? "");
  const [repoVisibility, setRepoVisibility] = useState<RepoVisibility>(
    initialEntry?.repo_visibility ?? "none",
  );
  const [repoUrl, setRepoUrl] = useState(initialEntry?.repo_url ?? "");
  const [featuredInManifest, setFeaturedInManifest] = useState(
    initialEntry?.featured_in_manifest ?? false,
  );
  const [published, setPublished] = useState(initialEntry?.published ?? true);
  const [sortOrderText, setSortOrderText] = useState(
    String(initialEntry?.sort_order ?? 0),
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function deriveId(nextKind: EntryKind, nextTitle: string): string {
    const slug = slugify(nextTitle);
    return slug ? `${nextKind}-${slug}` : "";
  }

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!isEditing && !idTouched) {
      setId(deriveId(kind, value));
    }
  }

  function handleKindChange(value: EntryKind) {
    setKind(value);
    if (!isEditing && !idTouched) {
      setId(deriveId(value, title));
    }
  }

  function handleAddMetric() {
    setMetrics((prev) => [...prev, { label: "", value: "" }]);
  }

  function handleRemoveMetric(index: number) {
    setMetrics((prev) => prev.filter((_, i) => i !== index));
  }

  function handleMetricChange(
    index: number,
    key: "label" | "value",
    value: string,
  ) {
    setMetrics((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setSavedNotice(null);

    const parsedSortOrder = Number(sortOrderText.trim());
    const nonEmptyMetrics = metrics.filter(
      (row) => row.label.trim().length > 0 || row.value.trim().length > 0,
    );

    const candidate = {
      id: id.trim(),
      stop_id: stopId,
      kind,
      file_name: fileName,
      title,
      subtitle,
      body_paragraphs: splitParagraphs(bodyText),
      metrics: nonEmptyMetrics,
      tags: splitTags(tagsText),
      period_label: periodLabel,
      platform,
      live_url: liveUrl,
      repo_url: repoUrl,
      repo_visibility: repoVisibility,
      featured_in_manifest: featuredInManifest,
      published,
      sort_order: sortOrderText.trim() === "" ? Number.NaN : parsedSortOrder,
    };

    const parsed = entryInputSchema.safeParse(candidate);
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
      const firstMessage = Object.values(nextErrors)[0];
      setFormError(
        firstMessage ?? "Fix the highlighted fields before saving this Log Entry.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmit(parsed.data);
      if (result && !result.ok) {
        setFormError(result.error);
        return;
      }
      setSavedNotice("Log Entry saved.");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save Log Entry.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!initialEntry || !onDelete) return;
    setFormError(null);
    setDeleting(true);
    try {
      const result = await onDelete(initialEntry.id);
      if (result && !result.ok) {
        setFormError(result.error);
        setConfirmingDelete(false);
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to delete Log Entry.",
      );
      setConfirmingDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  const metricErrorKeys = Object.keys(fieldErrors).filter((key) =>
    key.startsWith("metrics"),
  );

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6 rounded-xl border border-[var(--line)] bg-[var(--pan)] p-5 shadow-sm sm:p-8"
    >
      {formError ? (
        <div
          role="alert"
          className="rounded-md border border-[var(--danger)]/50 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[var(--danger)]"
        >
          {formError}
        </div>
      ) : null}

      {savedNotice ? (
        <div
          role="status"
          className="rounded-md border border-[var(--brass-stroke)]/50 bg-[var(--brass)]/10 px-4 py-3 text-sm font-medium text-[var(--ink)]"
        >
          {savedNotice}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="entry-stop-id" className={LABEL_CLASS}>
            Stop
          </label>
          <select
            id="entry-stop-id"
            name="stop_id"
            value={stopId}
            onChange={(e) => setStopId(e.target.value as StopId)}
            aria-invalid={Boolean(fieldErrors.stop_id)}
            className={INPUT_CLASS}
          >
            {stops.map((stop) => (
              <option key={stop.id} value={stop.id}>
                {stop.title} — {stop.region_name}
              </option>
            ))}
          </select>
          {fieldErrors.stop_id ? (
            <p className={ERROR_CLASS}>{fieldErrors.stop_id}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="entry-kind" className={LABEL_CLASS}>
            Kind
          </label>
          <select
            id="entry-kind"
            name="kind"
            value={kind}
            onChange={(e) => handleKindChange(e.target.value as EntryKind)}
            aria-invalid={Boolean(fieldErrors.kind)}
            className={INPUT_CLASS}
          >
            {ENTRY_KINDS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          {fieldErrors.kind ? (
            <p className={ERROR_CLASS}>{fieldErrors.kind}</p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="entry-id" className={LABEL_CLASS}>
            Entry ID
          </label>
          <input
            id="entry-id"
            name="id"
            type="text"
            value={id}
            readOnly={isEditing}
            onChange={(e) => {
              setIdTouched(true);
              setId(e.target.value);
            }}
            aria-invalid={Boolean(fieldErrors.id)}
            placeholder="project-my-build"
            className={`${INPUT_CLASS} font-mono text-xs ${isEditing ? "opacity-75" : ""}`}
          />
          {fieldErrors.id ? <p className={ERROR_CLASS}>{fieldErrors.id}</p> : null}
        </div>

        <div>
          <label htmlFor="entry-file-name" className={LABEL_CLASS}>
            File name
          </label>
          <input
            id="entry-file-name"
            name="file_name"
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.file_name)}
            placeholder="my_build.md"
            className={`${INPUT_CLASS} font-mono text-xs`}
          />
          {fieldErrors.file_name ? (
            <p className={ERROR_CLASS}>{fieldErrors.file_name}</p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="entry-title" className={LABEL_CLASS}>
            Title
          </label>
          <input
            id="entry-title"
            name="title"
            type="text"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            aria-invalid={Boolean(fieldErrors.title)}
            className={INPUT_CLASS}
          />
          {fieldErrors.title ? (
            <p className={ERROR_CLASS}>{fieldErrors.title}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="entry-subtitle" className={LABEL_CLASS}>
            Subtitle
          </label>
          <input
            id="entry-subtitle"
            name="subtitle"
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            aria-invalid={Boolean(fieldErrors.subtitle)}
            className={INPUT_CLASS}
          />
          {fieldErrors.subtitle ? (
            <p className={ERROR_CLASS}>{fieldErrors.subtitle}</p>
          ) : null}
        </div>
      </div>

      <div>
        <label htmlFor="entry-body" className={LABEL_CLASS}>
          Body paragraphs
        </label>
        <p className="mt-0.5 text-xs text-[var(--mut)]">
          Separate paragraphs with a blank line.
        </p>
        <textarea
          id="entry-body"
          name="body_paragraphs"
          rows={6}
          value={bodyText}
          onChange={(e) => setBodyText(e.target.value)}
          aria-invalid={Boolean(fieldErrors.body_paragraphs)}
          className="mt-1.5 w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-sm leading-relaxed text-[var(--ink)]"
        />
        {fieldErrors.body_paragraphs ? (
          <p className={ERROR_CLASS}>{fieldErrors.body_paragraphs}</p>
        ) : null}
      </div>

      <fieldset className="rounded-lg border border-[var(--line)] bg-[var(--bg)]/40 p-4">
        <legend className="px-1 text-sm font-semibold text-[var(--ink)]">
          Metrics
        </legend>

        <div className="mt-2 space-y-3">
          {metrics.length === 0 ? (
            <p className="text-xs text-[var(--mut)]">
              No metrics added yet. Add concise label/value pairs (for example,
              Latency and 120ms).
            </p>
          ) : (
            metrics.map((metric, index) => (
              <div
                key={index}
                className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]"
              >
                <div>
                  <label
                    htmlFor={`metric-label-${index}`}
                    className="block text-xs font-medium text-[var(--mut)]"
                  >
                    Metric label {index + 1}
                  </label>
                  <input
                    id={`metric-label-${index}`}
                    type="text"
                    value={metric.label}
                    onChange={(e) =>
                      handleMetricChange(index, "label", e.target.value)
                    }
                    className={INPUT_CLASS}
                    placeholder="BERTScore F1"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`metric-value-${index}`}
                    className="block text-xs font-medium text-[var(--mut)]"
                  >
                    Metric value {index + 1}
                  </label>
                  <input
                    id={`metric-value-${index}`}
                    type="text"
                    value={metric.value}
                    onChange={(e) =>
                      handleMetricChange(index, "value", e.target.value)
                    }
                    className={INPUT_CLASS}
                    placeholder="0.87"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveMetric(index)}
                  className="hover-brass inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md border border-[var(--line)] bg-[var(--pan)] px-3 text-xs font-semibold text-[var(--ink)]"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>

        {metricErrorKeys.map((key) => (
          <p key={key} className={ERROR_CLASS}>
            {fieldErrors[key]}
          </p>
        ))}

        <button
          type="button"
          onClick={handleAddMetric}
          className="hover-brass mt-3 inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-[var(--line)] bg-[var(--pan)] px-3 text-xs font-semibold text-[var(--ink)]"
        >
          + Add metric
        </button>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <label htmlFor="entry-tags" className={LABEL_CLASS}>
            Tags
          </label>
          <input
            id="entry-tags"
            name="tags"
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="Next.js, TypeScript"
            className={INPUT_CLASS}
          />
          <p className="mt-0.5 text-[11px] text-[var(--mut)]">Comma-separated</p>
        </div>

        <div>
          <label htmlFor="entry-period" className={LABEL_CLASS}>
            Period label
          </label>
          <input
            id="entry-period"
            name="period_label"
            type="text"
            value={periodLabel}
            onChange={(e) => setPeriodLabel(e.target.value)}
            placeholder="2025 — Present"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="entry-platform" className={LABEL_CLASS}>
            Platform
          </label>
          <input
            id="entry-platform"
            name="platform"
            type="text"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            placeholder="Medium, Dev.to, RePEc"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="entry-live-url" className={LABEL_CLASS}>
            Live URL
          </label>
          <input
            id="entry-live-url"
            name="live_url"
            type="text"
            value={liveUrl}
            onChange={(e) => setLiveUrl(e.target.value)}
            aria-invalid={Boolean(fieldErrors.live_url)}
            placeholder="https://example.com"
            className={INPUT_CLASS}
          />
          {fieldErrors.live_url ? (
            <p className={ERROR_CLASS}>{fieldErrors.live_url}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="entry-repo-visibility" className={LABEL_CLASS}>
            Repo visibility
          </label>
          <select
            id="entry-repo-visibility"
            name="repo_visibility"
            value={repoVisibility}
            onChange={(e) =>
              setRepoVisibility(e.target.value as RepoVisibility)
            }
            className={INPUT_CLASS}
          >
            {REPO_VISIBILITIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="entry-repo-url" className={LABEL_CLASS}>
            Repo URL
          </label>
          <input
            id="entry-repo-url"
            name="repo_url"
            type="text"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            aria-invalid={Boolean(fieldErrors.repo_url)}
            placeholder="https://github.com/owner/repo"
            className={INPUT_CLASS}
          />
          {fieldErrors.repo_url ? (
            <p className={ERROR_CLASS}>{fieldErrors.repo_url}</p>
          ) : null}
        </div>
      </div>

      <div className="grid items-end gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="entry-sort-order" className={LABEL_CLASS}>
            Sort order
          </label>
          <input
            id="entry-sort-order"
            name="sort_order"
            type="number"
            step={1}
            value={sortOrderText}
            onChange={(e) => setSortOrderText(e.target.value)}
            aria-invalid={Boolean(fieldErrors.sort_order)}
            className={INPUT_CLASS}
          />
          {fieldErrors.sort_order ? (
            <p className={ERROR_CLASS}>{fieldErrors.sort_order}</p>
          ) : null}
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-md border border-[var(--line)] bg-[var(--bg)]/60 px-3 text-sm font-medium text-[var(--ink)]">
          <input
            type="checkbox"
            checked={featuredInManifest}
            onChange={(e) => setFeaturedInManifest(e.target.checked)}
            className="h-4 w-4 accent-[var(--brass)]"
          />
          Featured in Ship&apos;s Manifest
        </label>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-md border border-[var(--line)] bg-[var(--bg)]/60 px-3 text-sm font-medium text-[var(--ink)]">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
            className="h-4 w-4 accent-[var(--brass)]"
          />
          Published
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={submitting || deleting}
            className="hover-brass-fill inline-flex min-h-[44px] cursor-pointer items-center rounded-md bg-[var(--brass)] px-5 text-sm font-semibold text-[var(--pan)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Saving..." : "Save entry"}
          </button>
          <Link
            href={cancelHref}
            className="hover-brass inline-flex min-h-[44px] items-center rounded-md border border-[var(--line)] bg-[var(--bg)] px-4 text-sm font-semibold text-[var(--ink)]"
          >
            Cancel
          </Link>
        </div>

        {isEditing && onDelete ? (
          <div className="flex flex-wrap items-center gap-2">
            {confirmingDelete ? (
              <>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                  className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-[var(--danger)] bg-[var(--danger)] px-4 text-xs font-semibold text-[var(--pan)] hover:opacity-90 disabled:opacity-60"
                >
                  {deleting ? "Deleting..." : "Confirm delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={deleting}
                  className="hover-brass inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--ink)]"
                >
                  Keep entry
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-[var(--danger)]/50 bg-transparent px-4 text-xs font-semibold text-[var(--danger)] hover:border-[var(--danger)] hover:bg-[var(--danger)]/10"
              >
                Delete entry
              </button>
            )}
          </div>
        ) : null}
      </div>
    </form>
  );
}
