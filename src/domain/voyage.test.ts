import { describe, expect, it } from "vitest";
import {
  entryInputSchema,
  optionalSafeUrlSchema,
  profileUpdateSchema,
  safeUrlSchema,
  stopUpdateSchema,
} from "./schemas";
import type { LogEntry, ProfileSettings, Stop, VoyageData } from "./types";
import {
  VIRTUAL_ABOUT_ID,
  VIRTUAL_CONTACT_ID,
  buildFinaleSummary,
  buildManifestProjection,
  buildVirtualProfileEntries,
  countPassportStamps,
  getEntriesForStop,
  isStopStamped,
  searchVoyageEntries,
} from "./voyage";

const SAMPLE_PROFILE: ProfileSettings = {
  full_name: "Inioluwa Daniel Osibajo",
  preferred_name: "Daniel",
  role_title: "Full-Stack Software Engineer",
  tagline: "Building resilient software systems across borders.",
  location: "Lagos, Nigeria",
  availability: "Open to engineering roles",
  bio_paragraphs: [
    "Engineer focused on full-stack web products and applied research.",
    "Writes technical essays on architecture and developer craft.",
  ],
  socials: {
    email: "hello@example.com",
    github: "https://github.com/chubbyini",
    linkedin: "https://www.linkedin.com/in/inioluwa-osibajo-b02231235/",
    medium: "https://medium.com/@example",
    devto: "https://dev.to/example",
  },
  skills: [
    { group: "Languages", items: ["TypeScript", "Python"] },
    { group: "Web", items: ["Next.js", "Tailwind CSS"] },
  ],
};

const SAMPLE_STOPS: Stop[] = [
  {
    id: "africa",
    sort_order: 1,
    title: "Home Port",
    region_name: "Africa",
    headline: "Where products begin",
    narration: "Origin chapter narration.",
    color: "#c26d3a",
    longitude: 3.4,
    latitude: 6.5,
  },
  {
    id: "namerica",
    sort_order: 2,
    title: "Foundations",
    region_name: "North America",
    headline: "Systems at scale",
    narration: "Second chapter narration.",
    color: "#4d7c8a",
    longitude: -95,
    latitude: 39,
  },
  {
    id: "europe",
    sort_order: 3,
    title: "Dispatches",
    region_name: "Europe",
    headline: "Field essays and notes",
    narration: "Third chapter narration.",
    color: "#5f7d5b",
    longitude: 12,
    latitude: 50,
  },
  {
    id: "asia",
    sort_order: 4,
    title: "Research",
    region_name: "Asia",
    headline: "Applied NLP inquiry",
    narration: "Fourth chapter narration.",
    color: "#8f6582",
    longitude: 100,
    latitude: 35,
  },
  {
    id: "oceania",
    sort_order: 5,
    title: "Record",
    region_name: "Oceania",
    headline: "Experience and study",
    narration: "Fifth chapter narration.",
    color: "#b08446",
    longitude: 135,
    latitude: -25,
  },
  {
    id: "samerica",
    sort_order: 6,
    title: "Ideas Lab",
    region_name: "South America",
    headline: "Unfinished experiments",
    narration: "Sixth chapter narration.",
    color: "#7a8450",
    longitude: -60,
    latitude: -15,
  },
  {
    id: "antarctica",
    sort_order: 7,
    title: "Beacon",
    region_name: "Antarctica",
    headline: "About and contact",
    narration: "Final chapter narration.",
    color: "#567085",
    longitude: 0,
    latitude: -78,
  },
];

const SAMPLE_ENTRIES: LogEntry[] = [
  {
    id: "proj-convoy",
    stop_id: "africa",
    kind: "project",
    file_name: "convoy.md",
    title: "Convoy",
    subtitle: "Logistics dispatch platform",
    body_paragraphs: ["Coordinates fleet dispatch across regional hubs."],
    metrics: [{ label: "Latency", value: "sub-200ms" }],
    tags: ["Next.js", "PostgreSQL"],
    period_label: "2026",
    platform: "Web",
    live_url: "https://convoy.example.com",
    repo_url: null,
    repo_visibility: "private",
    featured_in_manifest: true,
    published: true,
    sort_order: 2,
  },
  {
    id: "proj-mark",
    stop_id: "africa",
    kind: "project",
    file_name: "sojourner-mark.md",
    title: "Sojourner Mark",
    subtitle: "Brand token and loader package",
    body_paragraphs: ["Waymark SVG and CSS token package published on npm."],
    metrics: [],
    tags: ["npm", "SVG"],
    period_label: "2026",
    platform: "npm",
    live_url: "https://www.npmjs.com/package/@sojournerbuilds/mark",
    repo_url: null,
    repo_visibility: "none",
    featured_in_manifest: true,
    published: true,
    sort_order: 1,
  },
  {
    id: "proj-draft",
    stop_id: "africa",
    kind: "project",
    file_name: "hidden-draft.md",
    title: "Hidden Draft",
    subtitle: "Unpublished experiment",
    body_paragraphs: ["Should stay hidden from public views."],
    metrics: [],
    tags: ["secret-tag"],
    period_label: null,
    platform: null,
    live_url: null,
    repo_url: null,
    repo_visibility: "none",
    featured_in_manifest: true,
    published: false,
    sort_order: 3,
  },
  {
    id: "proj-internal",
    stop_id: "namerica",
    kind: "project",
    file_name: "ikomchat.md",
    title: "IkomChat",
    subtitle: "Realtime messaging app",
    body_paragraphs: ["Direct messaging with presence indicators."],
    metrics: [],
    tags: ["WebSockets"],
    period_label: "2025",
    platform: "Web",
    live_url: null,
    repo_url: "https://github.com/example/ikomchat",
    repo_visibility: "public",
    featured_in_manifest: false,
    published: true,
    sort_order: 1,
  },
  {
    id: "essay-1",
    stop_id: "europe",
    kind: "essay",
    file_name: "state-machines.md",
    title: "Designing Calm UI State",
    subtitle: "Modeling transitions cleanly",
    body_paragraphs: ["Clear states eliminate ambiguous UI flicker."],
    metrics: [],
    tags: ["Architecture", "Frontend"],
    period_label: "May 2026",
    platform: "Medium",
    live_url: "https://medium.com/@example/state-machines-abcdef123456",
    repo_url: null,
    repo_visibility: "none",
    featured_in_manifest: false,
    published: true,
    sort_order: 1,
  },
  {
    id: "paper-nlp",
    stop_id: "asia",
    kind: "paper",
    file_name: "nlp-paper.pdf",
    title: "Efficient Summarization on Constrained Hardware",
    subtitle: "Applied NLP evaluation",
    body_paragraphs: ["Achieved 0.87 BERTScore F1 on a 12 GB GPU."],
    metrics: [{ label: "BERTScore F1", value: "0.87" }],
    tags: ["NLP", "Research"],
    period_label: "July 2025",
    platform: "RePEc",
    live_url: "https://ideas.repec.org/example",
    repo_url: null,
    repo_visibility: "none",
    featured_in_manifest: false,
    published: true,
    sort_order: 1,
  },
  {
    id: "exp-1",
    stop_id: "oceania",
    kind: "experience",
    file_name: "junior-swe.md",
    title: "Junior Software Engineer",
    subtitle: "Systems Engineering Team",
    body_paragraphs: ["Built APIs and operational dashboards."],
    metrics: [],
    tags: ["TypeScript"],
    period_label: "Jun 2026 – Present",
    platform: "Full-time",
    live_url: null,
    repo_url: null,
    repo_visibility: "none",
    featured_in_manifest: false,
    published: true,
    sort_order: 2,
  },
  {
    id: "exp-2",
    stop_id: "oceania",
    kind: "experience",
    file_name: "logistics-intern.md",
    title: "Logistics Software Intern",
    subtitle: "Regional Operations",
    body_paragraphs: ["Supported dispatch automation tools."],
    metrics: [],
    tags: ["Operations"],
    period_label: "Dec 2025 – Jun 2026",
    platform: "Internship",
    live_url: null,
    repo_url: null,
    repo_visibility: "none",
    featured_in_manifest: false,
    published: true,
    sort_order: 1,
  },
  {
    id: "edu-1",
    stop_id: "oceania",
    kind: "education",
    file_name: "bsc-cs.md",
    title: "B.Sc. Computer Science",
    subtitle: "University Program",
    body_paragraphs: ["Focus on software engineering and algorithms."],
    metrics: [],
    tags: ["Education"],
    period_label: "2021 – 2025",
    platform: null,
    live_url: null,
    repo_url: null,
    repo_visibility: "none",
    featured_in_manifest: false,
    published: true,
    sort_order: 3,
  },
];

const SAMPLE_VOYAGE: VoyageData = {
  stops: SAMPLE_STOPS,
  entries: SAMPLE_ENTRIES,
  profile: SAMPLE_PROFILE,
};

describe("schemas", () => {
  describe("safeUrlSchema", () => {
    it("accepts https, http, and mailto URLs", () => {
      expect(safeUrlSchema.safeParse("https://sojourner.world").success).toBe(true);
      expect(safeUrlSchema.safeParse("http://localhost:3000/test").success).toBe(true);
      expect(safeUrlSchema.safeParse("mailto:hello@example.com").success).toBe(true);
    });

    it("rejects javascript:, data:, malformed, and bare strings", () => {
      expect(safeUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
      expect(safeUrlSchema.safeParse("JAVASCRIPT:alert(1)").success).toBe(false);
      expect(safeUrlSchema.safeParse("data:text/html,<script>").success).toBe(false);
      expect(safeUrlSchema.safeParse("ftp://example.com/file").success).toBe(false);
      expect(safeUrlSchema.safeParse("github.com/chubbyini").success).toBe(false);
      expect(safeUrlSchema.safeParse("not a url").success).toBe(false);
      expect(safeUrlSchema.safeParse("").success).toBe(false);
    });
  });

  describe("optionalSafeUrlSchema", () => {
    it("transforms empty, null, and undefined to null", () => {
      expect(optionalSafeUrlSchema.parse("")).toBeNull();
      expect(optionalSafeUrlSchema.parse("   ")).toBeNull();
      expect(optionalSafeUrlSchema.parse(null)).toBeNull();
      expect(optionalSafeUrlSchema.parse(undefined)).toBeNull();
    });

    it("passes valid URLs and rejects unsafe URLs", () => {
      expect(optionalSafeUrlSchema.parse("https://example.com")).toBe("https://example.com");
      expect(optionalSafeUrlSchema.safeParse("javascript:void(0)").success).toBe(false);
    });
  });

  describe("stopUpdateSchema", () => {
    it("validates hex colors and coordinate bounds", () => {
      const valid = {
        id: "africa",
        sort_order: 1,
        title: "Home Port",
        region_name: "Africa",
        headline: "Origin",
        narration: "Start of voyage.",
        color: "#c26d3a",
        longitude: 3.4,
        latitude: 6.5,
      };
      expect(stopUpdateSchema.safeParse(valid).success).toBe(true);
      expect(stopUpdateSchema.safeParse({ ...valid, color: "#fff" }).success).toBe(false);
      expect(stopUpdateSchema.safeParse({ ...valid, color: "red" }).success).toBe(false);
      expect(stopUpdateSchema.safeParse({ ...valid, longitude: 181 }).success).toBe(false);
      expect(stopUpdateSchema.safeParse({ ...valid, latitude: 86 }).success).toBe(false);
    });
  });

  describe("entryInputSchema", () => {
    it("rejects public repo_visibility when repo_url is null or empty", () => {
      const base = {
        ...SAMPLE_ENTRIES[3],
        repo_visibility: "public" as const,
      };
      expect(entryInputSchema.safeParse({ ...base, repo_url: null }).success).toBe(false);
      expect(entryInputSchema.safeParse({ ...base, repo_url: "" }).success).toBe(false);
      expect(
        entryInputSchema.safeParse({ ...base, repo_url: "https://github.com/example/repo" }).success,
      ).toBe(true);
    });

    it("allows private or none repo_visibility without repo_url", () => {
      expect(entryInputSchema.safeParse(SAMPLE_ENTRIES[0]).success).toBe(true);
      expect(entryInputSchema.safeParse(SAMPLE_ENTRIES[1]).success).toBe(true);
    });
  });

  describe("profileUpdateSchema", () => {
    it("validates profile email and social URLs strictly", () => {
      expect(profileUpdateSchema.safeParse(SAMPLE_PROFILE).success).toBe(true);
      expect(
        profileUpdateSchema.safeParse({
          ...SAMPLE_PROFILE,
          socials: { ...SAMPLE_PROFILE.socials, email: "not-an-email" },
        }).success,
      ).toBe(false);
      expect(
        profileUpdateSchema.safeParse({
          ...SAMPLE_PROFILE,
          socials: { ...SAMPLE_PROFILE.socials, github: "javascript:alert(1)" },
        }).success,
      ).toBe(false);
    });
  });
});

describe("voyage domain engine", () => {
  describe("buildVirtualProfileEntries", () => {
    it("synthesizes profile:about and profile:contact from ProfileSettings", () => {
      const virtual = buildVirtualProfileEntries(SAMPLE_PROFILE);
      expect(virtual).toHaveLength(2);

      const [about, contact] = virtual;
      expect(about.id).toBe(VIRTUAL_ABOUT_ID);
      expect(about.stop_id).toBe("antarctica");
      expect(about.kind).toBe("profile");
      expect(about.file_name).toBe("about.md");
      expect(about.title).toBe(SAMPLE_PROFILE.full_name);
      expect(about.subtitle).toBe(SAMPLE_PROFILE.role_title);
      expect(about.body_paragraphs).toEqual(SAMPLE_PROFILE.bio_paragraphs);
      expect(about.isVirtual).toBe(true);
      expect(about.published).toBe(true);

      expect(contact.id).toBe(VIRTUAL_CONTACT_ID);
      expect(contact.stop_id).toBe("antarctica");
      expect(contact.kind).toBe("profile");
      expect(contact.file_name).toBe("contact.txt");
      expect(contact.subtitle).toBe(SAMPLE_PROFILE.availability);
      expect(contact.body_paragraphs.join(" ")).toContain(SAMPLE_PROFILE.location);
      expect(contact.live_url).toBeNull();
      expect(contact.isVirtual).toBe(true);
      expect(contact.published).toBe(true);
    });
  });

  describe("getEntriesForStop", () => {
    it("filters unpublished entries by default and sorts by sort_order", () => {
      const pub = getEntriesForStop(SAMPLE_VOYAGE, "africa");
      expect(pub.map((e) => e.id)).toEqual(["proj-mark", "proj-convoy"]);

      const all = getEntriesForStop(SAMPLE_VOYAGE, "africa", { includeUnpublished: true });
      expect(all.map((e) => e.id)).toEqual(["proj-mark", "proj-convoy", "proj-draft"]);
    });

    it("prepends virtual profile entries for antarctica", () => {
      const entries = getEntriesForStop(SAMPLE_VOYAGE, "antarctica");
      expect(entries.map((e) => e.id)).toEqual([VIRTUAL_ABOUT_ID, VIRTUAL_CONTACT_ID]);
    });
  });

  describe("isStopStamped and countPassportStamps", () => {
    it("returns false when a Stop has zero published entries", () => {
      expect(isStopStamped([], new Set())).toBe(false);
      expect(isStopStamped([], new Set(["proj-convoy"]))).toBe(false);
    });

    it("returns false when only a subset of entries are seen, true when all are seen", () => {
      const africaEntries = getEntriesForStop(SAMPLE_VOYAGE, "africa");
      expect(isStopStamped(africaEntries, new Set(["proj-mark"]))).toBe(false);
      expect(isStopStamped(africaEntries, new Set(["proj-mark", "proj-convoy"]))).toBe(true);
    });

    it("counts stamped Stops across the Voyage without counting empty Stops", () => {
      const seen = new Set([
        "proj-mark",
        "proj-convoy",
        VIRTUAL_ABOUT_ID,
        VIRTUAL_CONTACT_ID,
      ]);
      // samerica has zero entries in SAMPLE_VOYAGE — must not count as stamped
      expect(countPassportStamps(SAMPLE_VOYAGE, seen)).toBe(2);
    });
  });

  describe("searchVoyageEntries", () => {
    it("returns [] for empty or whitespace queries", () => {
      expect(searchVoyageEntries(SAMPLE_VOYAGE, "")).toEqual([]);
      expect(searchVoyageEntries(SAMPLE_VOYAGE, "   ")).toEqual([]);
    });

    it("matches Stop title, region, file_name, subtitle, body, tags, platform, and period case-insensitively", () => {
      expect(searchVoyageEntries(SAMPLE_VOYAGE, "dispatches").map((r) => r.entry.id)).toEqual([
        "essay-1",
      ]);
      expect(searchVoyageEntries(SAMPLE_VOYAGE, "sojourner-mark.md").map((r) => r.entry.id)).toEqual([
        "proj-mark",
      ]);
      expect(searchVoyageEntries(SAMPLE_VOYAGE, "constrained hardware").map((r) => r.entry.id)).toEqual([
        "paper-nlp",
      ]);
      expect(searchVoyageEntries(SAMPLE_VOYAGE, "bertscore").map((r) => r.entry.id)).toEqual([
        "paper-nlp",
      ]);
      expect(searchVoyageEntries(SAMPLE_VOYAGE, "websockets").map((r) => r.entry.id)).toEqual([
        "proj-internal",
      ]);
      expect(searchVoyageEntries(SAMPLE_VOYAGE, "repec").map((r) => r.entry.id)).toEqual([
        "paper-nlp",
      ]);
      expect(searchVoyageEntries(SAMPLE_VOYAGE, "july 2025").map((r) => r.entry.id)).toEqual([
        "paper-nlp",
      ]);
    });

    it("includes Stop 7 virtual entries and excludes unpublished entries", () => {
      expect(searchVoyageEntries(SAMPLE_VOYAGE, "lagos").map((r) => r.entry.id)).toEqual([
        VIRTUAL_CONTACT_ID,
      ]);
      expect(searchVoyageEntries(SAMPLE_VOYAGE, "secret-tag")).toEqual([]);
    });
  });

  describe("buildFinaleSummary", () => {
    it("distinguishes session progress from persistent stamps and checks all-chapter completion", () => {
      const seen = new Set(["proj-mark", "proj-convoy", "proj-internal"]);
      const partialSessionStops = new Set<Stop["id"]>(["africa", "europe"]);
      const sessionOpened = new Set(["proj-mark"]);

      const partial = buildFinaleSummary(SAMPLE_VOYAGE, seen, partialSessionStops, sessionOpened);
      expect(partial).toEqual({
        sessionStopsVisited: 2,
        sessionFilesOpened: 1,
        totalStops: 7,
        totalStamps: 2,
        followedAllChapters: false,
      });

      const allStops = new Set<Stop["id"]>(SAMPLE_STOPS.map((s) => s.id));
      const complete = buildFinaleSummary(SAMPLE_VOYAGE, seen, allStops, sessionOpened);
      expect(complete.followedAllChapters).toBe(true);
      expect(complete.sessionStopsVisited).toBe(7);
      expect(complete.totalStamps).toBe(2);
    });
  });

  describe("buildManifestProjection", () => {
    it("groups published entries sorted by sort_order and derives counts from actual lengths", () => {
      const manifest = buildManifestProjection(SAMPLE_VOYAGE);
      expect(manifest.profile).toBe(SAMPLE_PROFILE);
      expect(manifest.experience.map((e) => e.id)).toEqual(["exp-2", "exp-1"]);
      expect(manifest.education.map((e) => e.id)).toEqual(["edu-1"]);
      expect(manifest.featuredProjects.map((e) => e.id)).toEqual(["proj-mark", "proj-convoy"]);
      expect(manifest.essays.map((e) => e.id)).toEqual(["essay-1"]);
      expect(manifest.papers.map((e) => e.id)).toEqual(["paper-nlp"]);
      expect(manifest.counts).toEqual({
        stops: 7,
        featuredProjects: 2,
        essays: 1,
        papers: 1,
        experienceRoles: 2,
      });
    });

    it("sorts cross-Stop entries deterministically by Stop sort_order, entry sort_order, then id regardless of input order", () => {
      const tiedEntries: LogEntry[] = [
        {
          ...SAMPLE_ENTRIES[0],
          id: "proj-z-africa",
          stop_id: "africa",
          featured_in_manifest: true,
          published: true,
          sort_order: 1,
        },
        {
          ...SAMPLE_ENTRIES[0],
          id: "proj-a-africa",
          stop_id: "africa",
          featured_in_manifest: true,
          published: true,
          sort_order: 1,
        },
        {
          ...SAMPLE_ENTRIES[0],
          id: "proj-namerica",
          stop_id: "namerica",
          featured_in_manifest: true,
          published: true,
          sort_order: 1,
        },
        {
          ...SAMPLE_ENTRIES[0],
          id: "proj-europe",
          stop_id: "europe",
          featured_in_manifest: true,
          published: true,
          sort_order: 0,
        },
      ];

      const forward = buildManifestProjection({
        ...SAMPLE_VOYAGE,
        stops: SAMPLE_STOPS,
        entries: tiedEntries,
      });
      const reversed = buildManifestProjection({
        ...SAMPLE_VOYAGE,
        stops: [...SAMPLE_STOPS].reverse(),
        entries: [...tiedEntries].reverse(),
      });

      const expectedOrder = [
        "proj-a-africa",
        "proj-z-africa",
        "proj-namerica",
        "proj-europe",
      ];
      expect(forward.featuredProjects.map((e) => e.id)).toEqual(expectedOrder);
      expect(reversed.featuredProjects.map((e) => e.id)).toEqual(expectedOrder);
    });
  });
});
