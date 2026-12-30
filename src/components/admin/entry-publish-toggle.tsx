"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toggleEntryPublishedAction } from "@/app/admin/actions";

interface EntryPublishToggleProps {
  entryId: string;
  title: string;
  published: boolean;
  onChanged?: (nextPublished: boolean) => void;
}

export function EntryPublishToggle({
  entryId,
  title,
  published,
  onChanged,
}: EntryPublishToggleProps) {
  const router = useRouter();
  const [current, setCurrent] = useState(published);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleToggle() {
    const next = !current;
    setError(null);
    setPending(true);
    setCurrent(next);

    try {
      const result = await toggleEntryPublishedAction(entryId, next);
      if (!result.ok) {
        setCurrent(!next);
        setError(result.error);
        return;
      }

      onChanged?.(next);
      router.refresh();
    } catch (err) {
      setCurrent(!next);
      setError(
        err instanceof Error ? err.message : "Failed to update visibility.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleToggle}
        disabled={pending}
        aria-pressed={current}
        aria-label={
          current ? `Unpublish ${title}` : `Publish ${title}`
        }
        className={
          current
            ? "hover-brass inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-[var(--brass-stroke)]/60 bg-[var(--brass)]/12 px-3 text-xs font-semibold text-[var(--brass)] disabled:cursor-not-allowed disabled:opacity-60"
            : "hover-brass inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--mut)] disabled:cursor-not-allowed disabled:opacity-60"
        }
      >
        {pending ? "Saving..." : current ? "Published" : "Draft"}
      </button>
      {error ? (
        <span role="alert" className="max-w-[200px] text-right text-[11px] text-[var(--danger)]">
          {error}
        </span>
      ) : null}
    </div>
  );
}
