import type { SupabaseClient } from "@supabase/supabase-js";
import {
  entryInputSchema,
  profileUpdateSchema,
  stopUpdateSchema,
} from "@/domain/schemas";
import type {
  LogEntry,
  MetricItem,
  ProfileSettings,
  SkillGroup,
  SocialLinks,
  Stop,
  VoyageData,
} from "@/domain/types";
import type { VoyageRepository } from "./types";

interface StopRow {
  id: Stop["id"];
  sort_order: number;
  title: string;
  region_name: string;
  headline: string;
  narration: string;
  color: string;
  longitude: number;
  latitude: number;
}

interface EntryRow {
  id: string;
  stop_id: LogEntry["stop_id"];
  kind: LogEntry["kind"];
  file_name: string;
  title: string;
  subtitle: string;
  body_paragraphs: string[] | null;
  metrics: MetricItem[] | null;
  tags: string[] | null;
  period_label: string | null;
  platform: string | null;
  live_url: string | null;
  repo_url: string | null;
  repo_visibility: LogEntry["repo_visibility"];
  featured_in_manifest: boolean;
  published: boolean;
  sort_order: number;
}

interface ProfileRow {
  full_name: string;
  preferred_name: string;
  role_title: string;
  tagline: string;
  location: string;
  availability: string;
  bio_paragraphs: string[] | null;
  socials: SocialLinks;
  skills: SkillGroup[] | null;
}

function mapStop(row: StopRow): Stop {
  return {
    id: row.id,
    sort_order: row.sort_order,
    title: row.title,
    region_name: row.region_name,
    headline: row.headline,
    narration: row.narration,
    color: row.color,
    longitude: row.longitude,
    latitude: row.latitude,
  };
}

function mapEntry(row: EntryRow): LogEntry {
  return {
    id: row.id,
    stop_id: row.stop_id,
    kind: row.kind,
    file_name: row.file_name,
    title: row.title,
    subtitle: row.subtitle,
    body_paragraphs: row.body_paragraphs ?? [],
    metrics: row.metrics ?? [],
    tags: row.tags ?? [],
    period_label: row.period_label ?? null,
    platform: row.platform ?? null,
    live_url: row.live_url ?? null,
    repo_url: row.repo_url ?? null,
    repo_visibility: row.repo_visibility,
    featured_in_manifest: row.featured_in_manifest,
    published: row.published,
    sort_order: row.sort_order,
  };
}

function mapProfile(row: ProfileRow): ProfileSettings {
  return {
    full_name: row.full_name,
    preferred_name: row.preferred_name,
    role_title: row.role_title,
    tagline: row.tagline,
    location: row.location,
    availability: row.availability,
    bio_paragraphs: row.bio_paragraphs ?? [],
    socials: row.socials,
    skills: row.skills ?? [],
  };
}

export class SupabaseVoyageAdapter implements VoyageRepository {
  constructor(
    private readonly clientFactory: () => Promise<SupabaseClient>,
    private readonly fallback: VoyageRepository,
  ) {}

  async getVoyageData(opts?: {
    includeUnpublished?: boolean;
  }): Promise<VoyageData> {
    const includeUnpublished = opts?.includeUnpublished ?? false;

    try {
      const client = await this.clientFactory();

      const entriesQuery = includeUnpublished
        ? client
            .from("entries")
            .select("*")
            .order("sort_order", { ascending: true })
            .order("stop_id", { ascending: true })
            .order("id", { ascending: true })
        : client
            .from("entries")
            .select("*")
            .eq("published", true)
            .order("sort_order", { ascending: true })
            .order("stop_id", { ascending: true })
            .order("id", { ascending: true });

      const [stopsRes, entriesRes, profileRes] = await Promise.all([
        client.from("stops").select("*").order("sort_order", { ascending: true }),
        entriesQuery,
        client.from("profile_settings").select("*").eq("id", 1).maybeSingle(),
      ]);

      if (stopsRes.error || entriesRes.error || profileRes.error) {
        const message = [stopsRes.error, entriesRes.error, profileRes.error]
          .filter(Boolean)
          .map((err) => err?.message ?? String(err))
          .join("; ");
        console.warn(
          `[SupabaseVoyageAdapter] Query error, falling back to seed data: ${message}`,
        );
        return this.fallback.getVoyageData(opts);
      }

      const stopsRows = (stopsRes.data ?? []) as StopRow[];
      const entriesRows = (entriesRes.data ?? []) as EntryRow[];
      const profileRow = profileRes.data as ProfileRow | null;

      if (stopsRows.length === 0 || !profileRow) {
        console.warn(
          "[SupabaseVoyageAdapter] Missing stops or profile_settings row, falling back to seed data.",
        );
        return this.fallback.getVoyageData(opts);
      }

      return {
        stops: stopsRows.map((row) => stopUpdateSchema.parse(mapStop(row))),
        entries: entriesRows.map((row) => entryInputSchema.parse(mapEntry(row))),
        profile: profileUpdateSchema.parse(mapProfile(profileRow)),
      };
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.warn(
        `[SupabaseVoyageAdapter] Failed to load Voyage data, falling back to seed data: ${detail}`,
      );
      return this.fallback.getVoyageData(opts);
    }
  }
}
