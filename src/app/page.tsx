import { getVoyageRepository } from "@/lib/repository";
import { VoyageShell } from "@/components/voyage/voyage-shell";

export default async function HomePage() {
  const data = await getVoyageRepository().getVoyageData();
  return <VoyageShell data={data} />;
}
