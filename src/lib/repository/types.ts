import type { VoyageData } from "@/domain/types";

export interface VoyageRepository {
  getVoyageData(opts?: { includeUnpublished?: boolean }): Promise<VoyageData>;
}
