import type { Metadata } from "next";
import { getVoyageRepository } from "@/lib/repository";
import { ManifestView } from "@/components/manifest/manifest-view";

export const metadata: Metadata = {
  title: "Ship's Manifest — Sojourner",
  description:
    "Single-source resume and printable ship's manifest for Inioluwa Daniel Osibajo.",
};

export default async function ManifestPage() {
  const data = await getVoyageRepository().getVoyageData();
  return <ManifestView data={data} />;
}
