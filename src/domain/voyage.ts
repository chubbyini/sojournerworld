import type {
  FinaleSummary,
  ManifestProjection,
  ProfileSettings,
  Stop,
  StopId,
  VoyageData,
  VoyageEntryView,
} from "./types";

export const VIRTUAL_ABOUT_ID = "profile:about";
export const VIRTUAL_CONTACT_ID = "profile:contact";

export function buildVirtualProfileEntries(
  profile: ProfileSettings,
): VoyageEntryView[] {
  const about: VoyageEntryView = {
    id: VIRTUAL_ABOUT_ID,
    stop_id: "antarctica",
    kind: "profile",
    file_name: "about.md",
    title: profile.full_name,
    subtitle: profile.role_title,
    body_paragraphs: [...profile.bio_paragraphs],
    metrics: [],
    tags: [],
    period_label: null,
    platform: null,
    live_url: null,
    repo_url: null,
    repo_visibility: "none",
    featured_in_manifest: false,
    published: true,
    sort_order: 0,
    isVirtual: true,
  };

  const contact: VoyageEntryView = {
    id: VIRTUAL_CONTACT_ID,
    stop_id: "antarctica",
    kind: "profile",
    file_name: "contact.txt",
    title: "Contact",
    subtitle: profile.availability,
    body_paragraphs: [
      `Location: ${profile.location}`,
      `Availability: ${profile.availability}`,
      "Use the links below to get in touch.",
    ],
    metrics: [],
    tags: [],
    period_label: null,
    platform: null,
    live_url: null,
    repo_url: null,
    repo_visibility: "none",
    featured_in_manifest: false,
    published: true,
    sort_order: 1,
    isVirtual: true,
  };

  return [about, contact];
}

export function getEntriesForStop(
  data: VoyageData,
  stopId: StopId,
  opts?: { includeUnpublished?: boolean },
): VoyageEntryView[] {
  const includeUnpublished = opts?.includeUnpublished ?? false;
  const dbEntries = data.entries
    .filter(
      (entry) =>
        entry.stop_id === stopId && (includeUnpublished || entry.published),
    )
    .sort((a, b) => a.sort_order - b.sort_order);

  if (stopId === "antarctica") {
    return [...buildVirtualProfileEntries(data.profile), ...dbEntries];
  }

  return dbEntries;
}

export function isStopStamped(
  entries: readonly Pick<VoyageEntryView, "id">[],
  seenIds: ReadonlySet<string>,
): boolean {
  return entries.length > 0 && entries.every((entry) => seenIds.has(entry.id));
}

export function countPassportStamps(
  data: VoyageData,
  seenIds: ReadonlySet<string>,
): number {
  return data.stops.reduce((count, stop) => {
    const entries = getEntriesForStop(data, stop.id);
    return isStopStamped(entries, seenIds) ? count + 1 : count;
  }, 0);
}

export function searchVoyageEntries(
  data: VoyageData,
  query: string,
): Array<{ stop: Stop; entry: VoyageEntryView }> {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return [];
  }

  const orderedStops = [...data.stops].sort(
    (a, b) => a.sort_order - b.sort_order,
  );
  const results: Array<{ stop: Stop; entry: VoyageEntryView }> = [];

  for (const stop of orderedStops) {
    const entries = getEntriesForStop(data, stop.id);
    for (const entry of entries) {
      const fields = [
        stop.title,
        stop.region_name,
        entry.file_name,
        entry.title,
        entry.subtitle,
        ...entry.body_paragraphs,
        ...entry.tags,
        entry.platform ?? "",
        entry.period_label ?? "",
      ];

      if (fields.some((field) => field.toLowerCase().includes(needle))) {
        results.push({ stop, entry });
      }
    }
  }

  return results;
}

export function buildFinaleSummary(
  data: VoyageData,
  seenIds: ReadonlySet<string>,
  sessionVisitedStops: ReadonlySet<StopId>,
  sessionOpenedIds: ReadonlySet<string>,
): FinaleSummary {
  const sessionStopsVisited = data.stops.filter((stop) =>
    sessionVisitedStops.has(stop.id),
  ).length;

  return {
    sessionStopsVisited,
    sessionFilesOpened: sessionOpenedIds.size,
    totalStops: data.stops.length,
    totalStamps: countPassportStamps(data, seenIds),
    followedAllChapters:
      data.stops.length > 0 &&
      data.stops.every((stop) => sessionVisitedStops.has(stop.id)),
  };
}

export function buildManifestProjection(data: VoyageData): ManifestProjection {
  const stopOrder = new Map<StopId, number>(
    data.stops.map((stop) => [stop.id, stop.sort_order]),
  );

  const published = data.entries
    .filter((entry) => entry.published)
    .sort((a, b) => {
      const stopDiff =
        (stopOrder.get(a.stop_id) ?? Number.MAX_SAFE_INTEGER) -
        (stopOrder.get(b.stop_id) ?? Number.MAX_SAFE_INTEGER);
      if (stopDiff !== 0) return stopDiff;
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return a.id.localeCompare(b.id);
    });

  const experience = published.filter((entry) => entry.kind === "experience");
  const education = published.filter((entry) => entry.kind === "education");
  const featuredProjects = published.filter(
    (entry) => entry.kind === "project" && entry.featured_in_manifest,
  );
  const essays = published.filter((entry) => entry.kind === "essay");
  const papers = published.filter((entry) => entry.kind === "paper");

  return {
    profile: data.profile,
    experience,
    education,
    featuredProjects,
    essays,
    papers,
    counts: {
      stops: data.stops.length,
      featuredProjects: featuredProjects.length,
      essays: essays.length,
      papers: papers.length,
      experienceRoles: experience.length,
    },
  };
}
