import { notFound, redirect } from "next/navigation";
import { EntryEditor } from "@/components/admin/entry-editor";
import { getKeeperOrNull } from "@/lib/supabase/guard";
import { getKeeperVoyageData } from "../../data";

export default async function EditAdminEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const keeper = await getKeeperOrNull();
  if (!keeper) {
    redirect("/admin/login");
  }

  const { id } = await params;
  let entryId: string;
  try {
    entryId = decodeURIComponent(id);
  } catch {
    notFound();
  }

  const data = await getKeeperVoyageData();
  const entry = data.entries.find((item) => item.id === entryId);
  if (!entry) {
    notFound();
  }

  const sortedStops = [...data.stops].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="space-y-6">
      <header className="border-b border-[var(--line)] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--brass)]">
          Edit Log Entry
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)]">
          {entry.title}
        </h1>
        <p className="mt-1 font-mono text-xs text-[var(--mut)]">{entry.id}</p>
      </header>

      <EntryEditor stops={sortedStops} initialEntry={entry} />
    </div>
  );
}
