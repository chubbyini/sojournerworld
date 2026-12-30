"use client";

import { useRouter } from "next/navigation";
import { deleteEntryAction, upsertEntryAction } from "@/app/admin/actions";
import type { EntryKind, LogEntry, Stop, StopId } from "@/domain/types";
import { EntryForm } from "./entry-form";

interface EntryEditorProps {
  stops: Stop[];
  initialEntry?: LogEntry;
  defaultKind?: EntryKind;
  defaultStopId?: StopId;
}

export function EntryEditor({
  stops,
  initialEntry,
  defaultKind,
  defaultStopId,
}: EntryEditorProps) {
  const router = useRouter();

  async function handleSubmit(entry: LogEntry) {
    const result = await upsertEntryAction(entry);
    if (!result.ok) {
      return result;
    }

    router.push("/admin/entries");
    router.refresh();
    return result;
  }

  async function handleDelete(id: string) {
    const result = await deleteEntryAction(id);
    if (!result.ok) {
      return result;
    }

    router.push("/admin/entries");
    router.refresh();
    return result;
  }

  return (
    <EntryForm
      stops={stops}
      initialEntry={initialEntry}
      defaultKind={defaultKind}
      defaultStopId={defaultStopId}
      onSubmit={handleSubmit}
      onDelete={initialEntry ? handleDelete : undefined}
    />
  );
}
