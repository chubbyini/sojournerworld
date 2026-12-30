import type { VoyageData } from "@/domain/types";
import { SEED_VOYAGE_DATA } from "./seed-data";
import type { VoyageRepository } from "./types";

export class SeedVoyageAdapter implements VoyageRepository {
  async getVoyageData(opts?: {
    includeUnpublished?: boolean;
  }): Promise<VoyageData> {
    const cloned = structuredClone(SEED_VOYAGE_DATA);
    const includeUnpublished = opts?.includeUnpublished ?? false;

    return {
      stops: cloned.stops.sort((a, b) => a.sort_order - b.sort_order),
      entries: cloned.entries
        .filter((entry) => includeUnpublished || entry.published)
        .sort((a, b) => a.sort_order - b.sort_order),
      profile: cloned.profile,
    };
  }
}
