import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { SEED_VOYAGE_DATA } from "../src/lib/repository/seed-data";

function sqlText(value: string | null): string {
  if (value === null) {
    return "null";
  }
  return `'${value.replaceAll("'", "''")}'`;
}

function sqlTextArray(values: readonly string[]): string {
  if (values.length === 0) {
    return "'{}'::text[]";
  }
  return `array[${values.map((v) => sqlText(v)).join(", ")}]::text[]`;
}

function sqlJsonb(value: unknown): string {
  return `${sqlText(JSON.stringify(value))}::jsonb`;
}

function sqlBool(value: boolean): string {
  return value ? "true" : "false";
}

function buildSeedSql(): string {
  const { profile, stops, entries } = SEED_VOYAGE_DATA;

  const lines: string[] = [
    "-- Auto-generated from src/lib/repository/seed-data.ts via `npm run seed:sql`.",
    "-- Do not edit manually; update seed-data.ts and re-run `npm run seed:sql`.",
    "",
    "begin;",
    "",
    "-- Profile settings (singleton id = 1)",
    "insert into public.profile_settings (",
    "  id, full_name, preferred_name, role_title, tagline, location, availability,",
    "  bio_paragraphs, socials, skills, updated_at",
    ") values (",
    `  1,`,
    `  ${sqlText(profile.full_name)},`,
    `  ${sqlText(profile.preferred_name)},`,
    `  ${sqlText(profile.role_title)},`,
    `  ${sqlText(profile.tagline)},`,
    `  ${sqlText(profile.location)},`,
    `  ${sqlText(profile.availability)},`,
    `  ${sqlTextArray(profile.bio_paragraphs)},`,
    `  ${sqlJsonb(profile.socials)},`,
    `  ${sqlJsonb(profile.skills)},`,
    "  now()",
    ")",
    "on conflict (id) do update set",
    "  full_name = excluded.full_name,",
    "  preferred_name = excluded.preferred_name,",
    "  role_title = excluded.role_title,",
    "  tagline = excluded.tagline,",
    "  location = excluded.location,",
    "  availability = excluded.availability,",
    "  bio_paragraphs = excluded.bio_paragraphs,",
    "  socials = excluded.socials,",
    "  skills = excluded.skills,",
    "  updated_at = now();",
    "",
    "-- Stops (7 voyage chapters)",
  ];

  for (const stop of stops) {
    lines.push(
      "insert into public.stops (",
      "  id, sort_order, title, region_name, headline, narration, color, longitude, latitude, updated_at",
      ") values (",
      `  ${sqlText(stop.id)},`,
      `  ${stop.sort_order},`,
      `  ${sqlText(stop.title)},`,
      `  ${sqlText(stop.region_name)},`,
      `  ${sqlText(stop.headline)},`,
      `  ${sqlText(stop.narration)},`,
      `  ${sqlText(stop.color)},`,
      `  ${stop.longitude},`,
      `  ${stop.latitude},`,
      "  now()",
      ")",
      "on conflict (id) do update set",
      "  sort_order = excluded.sort_order,",
      "  title = excluded.title,",
      "  region_name = excluded.region_name,",
      "  headline = excluded.headline,",
      "  narration = excluded.narration,",
      "  color = excluded.color,",
      "  longitude = excluded.longitude,",
      "  latitude = excluded.latitude,",
      "  updated_at = now();",
      "",
    );
  }

  lines.push("-- Log entries (Stop 7 uses virtual profile views only)");

  for (const entry of entries) {
    lines.push(
      "insert into public.entries (",
      "  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,",
      "  period_label, platform, live_url, repo_url, repo_visibility,",
      "  featured_in_manifest, published, sort_order, updated_at",
      ") values (",
      `  ${sqlText(entry.id)},`,
      `  ${sqlText(entry.stop_id)},`,
      `  ${sqlText(entry.kind)},`,
      `  ${sqlText(entry.file_name)},`,
      `  ${sqlText(entry.title)},`,
      `  ${sqlText(entry.subtitle)},`,
      `  ${sqlTextArray(entry.body_paragraphs)},`,
      `  ${sqlJsonb(entry.metrics)},`,
      `  ${sqlTextArray(entry.tags)},`,
      `  ${sqlText(entry.period_label)},`,
      `  ${sqlText(entry.platform)},`,
      `  ${sqlText(entry.live_url)},`,
      `  ${sqlText(entry.repo_url)},`,
      `  ${sqlText(entry.repo_visibility)},`,
      `  ${sqlBool(entry.featured_in_manifest)},`,
      `  ${sqlBool(entry.published)},`,
      `  ${entry.sort_order},`,
      "  now()",
      ")",
      "on conflict (id) do update set",
      "  stop_id = excluded.stop_id,",
      "  kind = excluded.kind,",
      "  file_name = excluded.file_name,",
      "  title = excluded.title,",
      "  subtitle = excluded.subtitle,",
      "  body_paragraphs = excluded.body_paragraphs,",
      "  metrics = excluded.metrics,",
      "  tags = excluded.tags,",
      "  period_label = excluded.period_label,",
      "  platform = excluded.platform,",
      "  live_url = excluded.live_url,",
      "  repo_url = excluded.repo_url,",
      "  repo_visibility = excluded.repo_visibility,",
      "  featured_in_manifest = excluded.featured_in_manifest,",
      "  published = excluded.published,",
      "  sort_order = excluded.sort_order,",
      "  updated_at = now();",
      "",
    );
  }

  lines.push("commit;");
  lines.push("");
  return lines.join("\n");
}

const outPath = path.resolve(process.cwd(), "supabase", "seed.sql");
mkdirSync(path.dirname(outPath), { recursive: true });
writeFileSync(outPath, buildSeedSql(), "utf8");
console.log(
  `Generated ${outPath} (${SEED_VOYAGE_DATA.stops.length} stops, ${SEED_VOYAGE_DATA.entries.length} entries).`,
);
