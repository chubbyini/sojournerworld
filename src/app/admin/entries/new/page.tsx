import { redirect } from "next/navigation";
import { EntryEditor } from "@/components/admin/entry-editor";
import { entryKindSchema, stopIdSchema } from "@/domain/schemas";
import { getKeeperOrNull } from "@/lib/supabase/guard";
import { getKeeperVoyageData } from "../../data";

export default async function NewAdminEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; stop?: string }>;
}) {
  const keeper = await getKeeperOrNull();
  if (!keeper) {
    redirect("/admin/login");
  }

  const resolvedParams = await searchParams;
  const parsedKind = entryKindSchema.safeParse(resolvedParams.kind);
  const parsedStop = stopIdSchema.safeParse(resolvedParams.stop);

  const data = await getKeeperVoyageData();
  const sortedStops = [...data.stops].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="space-y-6">
      <header className="border-b border-[var(--line)] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--brass)]">
          New Log Entry
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)]">
          Dock a new record
        </h1>
        <p className="mt-1 text-sm text-[var(--mut)]">
          Add a project, essay, paper, experience role, education record, or
          Ideas Lab concept.
        </p>
      </header>

      <EntryEditor
        stops={sortedStops}
        defaultKind={parsedKind.success ? parsedKind.data : undefined}
        defaultStopId={parsedStop.success ? parsedStop.data : undefined}
      />
    </div>
  );
}
