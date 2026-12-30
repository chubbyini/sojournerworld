import { redirect } from "next/navigation";
import { StopForm } from "@/components/admin/stop-form";
import { getKeeperOrNull } from "@/lib/supabase/guard";
import { getKeeperVoyageData } from "../data";

export default async function AdminStopsPage() {
  const keeper = await getKeeperOrNull();
  if (!keeper) {
    redirect("/admin/login");
  }

  const data = await getKeeperVoyageData();
  const sortedStops = [...data.stops].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="space-y-6">
      <header className="border-b border-[var(--line)] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--brass)]">
          Voyage Stops
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl tracking-tight text-[var(--ink)]">
          Chart chapters &amp; coordinates
        </h1>
        <p className="mt-1 text-sm text-[var(--mut)]">
          Update chapter narration, accent color, pin coordinates, and Voyage
          ordering for each of the seven Stops.
        </p>
      </header>

      <div className="space-y-5">
        {sortedStops.map((stop) => (
          <StopForm key={stop.id} stop={stop} />
        ))}
      </div>
    </div>
  );
}
