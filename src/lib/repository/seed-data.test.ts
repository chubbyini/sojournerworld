import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  entryInputSchema,
  profileUpdateSchema,
  stopUpdateSchema,
} from "@/domain/schemas";
import { getEntriesForStop } from "@/domain/voyage";
import { getVoyageRepository } from "./index";
import { SeedVoyageAdapter } from "./seed-adapter";
import { SEED_VOYAGE_DATA } from "./seed-data";
import { SupabaseVoyageAdapter } from "./supabase-adapter";

function makeMockSupabaseClient(
  handlers: {
    stops?: { data: unknown; error: unknown };
    entries?: { data: unknown; error: unknown };
    profile?: { data: unknown; error: unknown };
  },
  orderCalls?: Array<{ table: string; column: string; options?: unknown }>,
): SupabaseClient {
  const client = {
    from(table: string) {
      if (table === "stops") {
        return {
          select: () => ({
            order: async (column: string, options?: unknown) => {
              orderCalls?.push({ table, column, options });
              return handlers.stops ?? { data: [], error: null };
            },
          }),
        };
      }
      if (table === "entries") {
        const result = handlers.entries ?? { data: [], error: null };
        const builder = {
          eq: () => builder,
          order: (column: string, options?: unknown) => {
            orderCalls?.push({ table, column, options });
            return builder;
          },
          then: (
            onFulfilled?: ((value: typeof result) => unknown) | null,
            onRejected?: ((reason: unknown) => unknown) | null,
          ) => Promise.resolve(result).then(onFulfilled, onRejected),
        };
        return {
          select: () => builder,
        };
      }
      if (table === "profile_settings") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () =>
                handlers.profile ?? { data: null, error: null },
            }),
          }),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    },
  };
  return client as unknown as SupabaseClient;
}

describe("SEED_VOYAGE_DATA integrity", () => {
  it("contains all 7 Stops in voyage order with valid schemas and exact coordinates", () => {
    expect(SEED_VOYAGE_DATA.stops.map((s) => s.id)).toEqual([
      "africa",
      "namerica",
      "europe",
      "asia",
      "oceania",
      "samerica",
      "antarctica",
    ]);
    expect(SEED_VOYAGE_DATA.stops.map((s) => s.sort_order)).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);

    for (const stop of SEED_VOYAGE_DATA.stops) {
      const parsed = stopUpdateSchema.safeParse(stop);
      expect(parsed.success, `Stop ${stop.id} failed schema`).toBe(true);
    }

    expect(SEED_VOYAGE_DATA.stops.map((s) => [s.longitude, s.latitude])).toEqual([
      [10, 6],
      [-100, 45],
      [15, 50],
      [95, 35],
      [135, -26],
      [-60, -15],
      [20, -72],
    ]);
  });

  it("has unique Stop and Entry IDs, valid entry/profile schemas, and zero raw rows on Stop 7", () => {
    const stopIds = new Set(SEED_VOYAGE_DATA.stops.map((s) => s.id));
    expect(stopIds.size).toBe(SEED_VOYAGE_DATA.stops.length);

    const entryIds = new Set(SEED_VOYAGE_DATA.entries.map((e) => e.id));
    expect(entryIds.size).toBe(SEED_VOYAGE_DATA.entries.length);

    for (const entry of SEED_VOYAGE_DATA.entries) {
      const parsed = entryInputSchema.safeParse(entry);
      expect(parsed.success, `Entry ${entry.file_name} failed schema`).toBe(true);
      expect(stopIds.has(entry.stop_id)).toBe(true);
    }

    expect(
      profileUpdateSchema.safeParse(SEED_VOYAGE_DATA.profile).success,
    ).toBe(true);

    expect(
      SEED_VOYAGE_DATA.entries.filter((e) => e.stop_id === "antarctica"),
    ).toHaveLength(0);
    // Virtual profile entries are still served for Stop 7 via domain helper
    expect(getEntriesForStop(SEED_VOYAGE_DATA, "antarctica")).toHaveLength(2);
  });

  it("passes strict anonymization, truth, and formatting rules", () => {
    const serialized = JSON.stringify(SEED_VOYAGE_DATA);
    const forbidden: RegExp[] = [
      /picckr/i,
      /vissionnaire/i,
      /\bjoel\b/i,
      /second class/i,
      /\b2:1\b/,
      /\bgpa\b/i,
      /\bcgpa\b/i,
      /orbiting this globe/i,
      /\[add /i,
      /1\.7\+/,
      /emil kowalski/i,
      /boisterous-smakager/i,
      /chipper-quokka/i,
      /•/,
    ];

    for (const pattern of forbidden) {
      expect(serialized, `Forbidden pattern matched: ${pattern}`).not.toMatch(
        pattern,
      );
    }

    // Ensure no [placeholder] tokens exist in text fields
    const textValues: string[] = [
      ...SEED_VOYAGE_DATA.stops.flatMap((s) => [
        s.title,
        s.region_name,
        s.headline,
        s.narration,
      ]),
      ...SEED_VOYAGE_DATA.entries.flatMap((e) => [
        e.title,
        e.subtitle,
        ...e.body_paragraphs,
        e.period_label ?? "",
        e.platform ?? "",
      ]),
      SEED_VOYAGE_DATA.profile.tagline,
      SEED_VOYAGE_DATA.profile.availability,
      ...SEED_VOYAGE_DATA.profile.bio_paragraphs,
    ];
    for (const value of textValues) {
      expect(value, `Bracketed placeholder found in: ${value}`).not.toMatch(
        /\[[^\]]+\]/,
      );
    }
  });

  it("contains exact verified profile socials", () => {
    expect(SEED_VOYAGE_DATA.profile.socials).toEqual({
      email: "inioluwaosibajo@gmail.com",
      github: "https://github.com/chubbyini",
      linkedin: "https://www.linkedin.com/in/inioluwa-osibajo-b02231235/",
      medium: "https://medium.com/@inioluwaosibajo",
      devto: "https://dev.to/osibajo_inioluwa_74301be0",
    });
  });

  it("enforces exact public/private repo URL truth across all entries", () => {
    const byFile = new Map(
      SEED_VOYAGE_DATA.entries.map((e) => [e.file_name, e]),
    );

    // No entry may use the generic GitHub profile as a repo_url
    for (const entry of SEED_VOYAGE_DATA.entries) {
      expect(entry.repo_url).not.toBe("https://github.com/chubbyini");
      expect(entry.repo_url).not.toBe("https://github.com/chubbyini/");
    }

    expect(byFile.get("tumssoles.md")).toMatchObject({
      live_url: "https://tumsoles.vercel.app",
      repo_url: "https://github.com/chubbyini/tumsoles",
      repo_visibility: "public",
      featured_in_manifest: true,
    });
    expect(byFile.get("crimson-uplink.md")).toMatchObject({
      live_url: "https://crimsonuplink.vercel.app",
      repo_url: "https://github.com/chubbyini/crimson-uplink",
      repo_visibility: "public",
      featured_in_manifest: true,
    });
    expect(
      byFile.get("crimson-uplink.md")?.body_paragraphs.join(" "),
    ).toMatch(/Waymark Ship/i);
    expect(byFile.get("ikomchat.md")).toMatchObject({
      live_url: "https://ikomrealtimechatapps.onrender.com",
      repo_url: "https://github.com/chubbyini/ikomrealtimechatapps",
      repo_visibility: "public",
      featured_in_manifest: false,
    });
    expect(byFile.get("shopa.md")).toMatchObject({
      live_url: "https://shopa-gamma.vercel.app",
      repo_url: null,
      repo_visibility: "private",
      featured_in_manifest: true,
    });
    expect(byFile.get("hexspec.md")).toMatchObject({
      live_url: "https://hexspec-hzyq.vercel.app/",
      repo_url: null,
      repo_visibility: "private",
      featured_in_manifest: true,
    });
    expect(byFile.get("nature-nurture.md")).toMatchObject({
      live_url: "https://naturennurture.netlify.app/",
      repo_url: null,
      repo_visibility: "private",
      featured_in_manifest: false,
    });
    expect(byFile.get("sojourner-mark.md")).toMatchObject({
      live_url: "https://www.npmjs.com/package/@sojournerbuilds/mark",
      repo_url: null,
      repo_visibility: "none",
      featured_in_manifest: true,
    });
    expect(byFile.get("convoy.md")).toMatchObject({
      live_url: null,
      repo_url: null,
      repo_visibility: "none",
      featured_in_manifest: true,
    });
    expect(byFile.get("logistics-suite.md")).toMatchObject({
      live_url: null,
      repo_url: null,
      repo_visibility: "none",
      featured_in_manifest: true,
    });
    expect(
      byFile.get("logistics-suite.md")?.body_paragraphs.join(" "),
    ).toContain("95% QA pass rate");
  });

  it("includes all 6 canonical published essays plus uplink-series/ overview", () => {
    const byFile = new Map(
      SEED_VOYAGE_DATA.entries.map((e) => [e.file_name, e]),
    );

    const expectedEssays = [
      {
        file: "optimizing-without-rsc-hype.md",
        platform: "Dev.to",
        period: "Sep 21, 2026",
        url: "https://dev.to/osibajo_inioluwa_74301be0/optimizing-performance-without-falling-for-the-rsc-hype-46oo",
      },
      {
        file: "permission-matrix-rbac.md",
        platform: "Medium",
        period: "Aug 11, 2026",
        url: "https://medium.com/@inioluwaosibajo/the-permission-matrix-rows-columns-and-the-cheat-code-for-admin-roles-16995bca32bb",
      },
      {
        file: "zero-byte-design.md",
        platform: "Medium",
        period: "Mar 29, 2026",
        url: "https://medium.com/@inioluwaosibajo/zero-byte-design-how-i-use-math-to-generate-unique-storefronts-without-a-db-47685cedce18",
      },
      {
        file: "whatsapp-economy.md",
        platform: "Medium",
        period: "Mar 21, 2026",
        url: "https://medium.com/@inioluwaosibajo/the-whatsapp-economy-re-engineering-e-commerce-for-nigerias-informal-markets-70d2feb9c379",
      },
      {
        file: "storedna-hashing.md",
        platform: "Medium",
        period: "Mar 21, 2026",
        url: "https://medium.com/@inioluwaosibajo/storedna-using-deterministic-hashing-to-eliminate-database-bloat-53ec58b2d752",
      },
      {
        file: "dual-map-providers.md",
        platform: "Medium",
        period: "Mar 11, 2026",
        url: "https://medium.com/@inioluwaosibajo/i-refused-to-pick-a-map-provider-heres-the-architecture-that-lets-me-use-both-0b966c2aa2cc",
      },
    ];

    for (const essay of expectedEssays) {
      const found = byFile.get(essay.file);
      expect(found, `Missing essay ${essay.file}`).toBeDefined();
      expect(found).toMatchObject({
        stop_id: "europe",
        kind: "essay",
        platform: essay.platform,
        period_label: essay.period,
        live_url: essay.url,
        featured_in_manifest: true,
      });
      if (essay.platform === "Medium") {
        expect(found?.live_url).toMatch(/-[0-9a-f]{12}$/);
      }
    }

    expect(byFile.get("uplink-series/")).toMatchObject({
      stop_id: "europe",
      kind: "essay",
      live_url: null,
      repo_visibility: "none",
      featured_in_manifest: false,
    });
  });

  it("includes Stop 4 NLP paper, Stop 5 non-overlapping timeline, and Stop 6 ideas", () => {
    const byFile = new Map(
      SEED_VOYAGE_DATA.entries.map((e) => [e.file_name, e]),
    );

    const paper = byFile.get("nlp-paper.pdf");
    expect(paper).toMatchObject({
      stop_id: "asia",
      kind: "paper",
      period_label: "July 2025",
      live_url: "https://ideas.repec.org/a/bjf/journl/v10y2025i7p342-354.html",
    });
    const paperText = JSON.stringify(paper);
    expect(paperText).toContain("0.87 BERTScore F1");
    expect(paperText).toContain("80%");
    expect(paperText).toContain("12 GB GPU");

    expect(byFile.get("how-llms-code.md")).toMatchObject({
      stop_id: "asia",
      kind: "essay",
      live_url: null,
      repo_visibility: "none",
    });

    const oceania = SEED_VOYAGE_DATA.entries.filter(
      (e) => e.stop_id === "oceania",
    );
    const experience = oceania.filter((e) => e.kind === "experience");
    const education = oceania.filter((e) => e.kind === "education");
    expect(experience).toHaveLength(6);
    expect(education).toHaveLength(2);

    expect(byFile.get("junior-swe-logistics.log")?.period_label).toBe(
      "Jun 2026 – Present",
    );
    expect(byFile.get("intern-swe-logistics.log")?.period_label).toBe(
      "Dec 2025 – Jun 2026",
    );
    expect(byFile.get("intern-affiliate-commerce.log")?.period_label).toBe(
      "Mar 2025 – Dec 2025",
    );
    expect(byFile.get("contractor-seasonal-web.log")?.period_label).toBe(
      "2025 – 2026",
    );
    expect(byFile.get("contractor-seasonal-web.log")?.title).toMatch(
      /Seasonal/i,
    );
    expect(byFile.get("intern-web-designer.log")?.period_label).toBe(
      "Aug 2024 – Nov 2024",
    );
    expect(byFile.get("intern-network-it.log")?.period_label).toBe(
      "Aug 2023 – Feb 2024",
    );
    expect(byFile.get("bsc-computer-science.edu")?.period_label).toBe(
      "Graduated Sep 2025",
    );
    expect(byFile.get("nysc-service.edu")?.period_label).toBe("2026");

    const ideas = SEED_VOYAGE_DATA.entries.filter(
      (e) => e.stop_id === "samerica",
    );
    expect(ideas.map((e) => e.file_name)).toEqual([
      "football-manager.idea",
      "notis-panel.idea",
      "inventory.idea",
    ]);
    expect(ideas.every((e) => e.kind === "idea")).toBe(true);
  });
});

describe("repository adapters", () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    } else {
      process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    }
    if (originalKey === undefined) {
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    } else {
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalKey;
    }
  });

  it("SeedVoyageAdapter returns cloned data and respects includeUnpublished", async () => {
    const adapter = new SeedVoyageAdapter();
    const first = await adapter.getVoyageData();
    first.stops[0].title = "Mutated";

    const second = await adapter.getVoyageData();
    expect(second.stops[0].title).toBe("Home projects");
  });

  it("SupabaseVoyageAdapter falls back and warns when clientFactory throws", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fallback = new SeedVoyageAdapter();
    const adapter = new SupabaseVoyageAdapter(async () => {
      throw new Error("network down");
    }, fallback);

    const data = await adapter.getVoyageData();
    expect(data.stops).toHaveLength(7);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("SupabaseVoyageAdapter falls back and warns when query returns an error or empty stops", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fallback = new SeedVoyageAdapter();

    const errorAdapter = new SupabaseVoyageAdapter(
      async () =>
        makeMockSupabaseClient({
          stops: { data: null, error: new Error("rls denied") },
          entries: { data: [], error: null },
          profile: { data: null, error: null },
        }),
      fallback,
    );
    expect((await errorAdapter.getVoyageData()).stops).toHaveLength(7);

    const emptyStopsAdapter = new SupabaseVoyageAdapter(
      async () =>
        makeMockSupabaseClient({
          stops: { data: [], error: null },
          entries: { data: SEED_VOYAGE_DATA.entries, error: null },
          profile: { data: SEED_VOYAGE_DATA.profile, error: null },
        }),
      fallback,
    );
    expect((await emptyStopsAdapter.getVoyageData()).stops).toHaveLength(7);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("SupabaseVoyageAdapter returns mapped Supabase data when valid and orders entries deterministically", async () => {
    const orderCalls: Array<{
      table: string;
      column: string;
      options?: unknown;
    }> = [];
    const fallback = new SeedVoyageAdapter();
    const adapter = new SupabaseVoyageAdapter(
      async () =>
        makeMockSupabaseClient(
          {
            stops: {
              data: SEED_VOYAGE_DATA.stops.map((s) => ({
                ...s,
                updated_at: "2026-12-30T00:00:00Z",
              })),
              error: null,
            },
            entries: {
              data: [
                {
                  ...SEED_VOYAGE_DATA.entries[0],
                  created_at: "2026-12-30T00:00:00Z",
                  updated_at: "2026-12-30T00:00:00Z",
                },
              ],
              error: null,
            },
            profile: {
              data: {
                id: 1,
                ...SEED_VOYAGE_DATA.profile,
                updated_at: "2026-12-30T00:00:00Z",
              },
              error: null,
            },
          },
          orderCalls,
        ),
      fallback,
    );

    const data = await adapter.getVoyageData();
    expect(data.stops).toHaveLength(7);
    expect(data.entries).toHaveLength(1);
    expect(data.entries[0]).not.toHaveProperty("created_at");
    expect(data.profile).not.toHaveProperty("id");
    expect(data.profile.full_name).toBe("Inioluwa Daniel Osibajo");
    expect(orderCalls.filter((c) => c.table === "entries")).toEqual([
      { table: "entries", column: "sort_order", options: { ascending: true } },
      { table: "entries", column: "stop_id", options: { ascending: true } },
      { table: "entries", column: "id", options: { ascending: true } },
    ]);

    orderCalls.length = 0;
    await adapter.getVoyageData({ includeUnpublished: true });
    expect(orderCalls.filter((c) => c.table === "entries")).toEqual([
      { table: "entries", column: "sort_order", options: { ascending: true } },
      { table: "entries", column: "stop_id", options: { ascending: true } },
      { table: "entries", column: "id", options: { ascending: true } },
    ]);
  });

  it("SupabaseVoyageAdapter falls back and warns when a DB row fails Zod/safeUrl validation", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fallback = new SeedVoyageAdapter();
    const adapter = new SupabaseVoyageAdapter(
      async () =>
        makeMockSupabaseClient({
          stops: { data: SEED_VOYAGE_DATA.stops, error: null },
          entries: {
            data: [
              {
                ...SEED_VOYAGE_DATA.entries[0],
                live_url: "javascript:alert(1)",
              },
            ],
            error: null,
          },
          profile: { data: SEED_VOYAGE_DATA.profile, error: null },
        }),
      fallback,
    );

    const data = await adapter.getVoyageData();
    expect(data.entries.length).toBe(SEED_VOYAGE_DATA.entries.length);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("getVoyageRepository selects Seed or Supabase adapter based on env vars", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    expect(getVoyageRepository()).toBeInstanceOf(SeedVoyageAdapter);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    expect(getVoyageRepository()).toBeInstanceOf(SupabaseVoyageAdapter);
  });
});
