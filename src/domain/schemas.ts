import { z } from "zod";

const ALLOWED_PROTOCOLS = new Set(["https:", "http:", "mailto:"]);

export const safeUrlSchema = z
  .string()
  .trim()
  .min(1, "URL is required")
  .refine((val) => {
    try {
      const parsed = new URL(val);
      return ALLOWED_PROTOCOLS.has(parsed.protocol);
    } catch {
      return false;
    }
  }, "URL must use https:, http:, or mailto:");

export const optionalSafeUrlSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val) => (val === undefined || val === "" ? null : val))
  .pipe(safeUrlSchema.nullable());

export const stopIdSchema = z.enum([
  "africa",
  "namerica",
  "europe",
  "asia",
  "oceania",
  "samerica",
  "antarctica",
]);

export const entryKindSchema = z.enum([
  "project",
  "essay",
  "paper",
  "experience",
  "education",
  "idea",
]);

export const repoVisibilitySchema = z.enum(["public", "private", "none"]);

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a 6-digit hex value (e.g. #c26d3a)");

export const metricItemSchema = z.object({
  label: z.string().trim().min(1),
  value: z.string().trim().min(1),
});

export const skillGroupSchema = z.object({
  group: z.string().trim().min(1),
  items: z.array(z.string().trim().min(1)),
});

export const stopUpdateSchema = z.object({
  id: stopIdSchema,
  title: z.string().trim().min(1),
  region_name: z.string().trim().min(1),
  headline: z.string().trim().min(1),
  narration: z.string().trim().min(1),
  color: hexColorSchema,
  longitude: z.number().finite().min(-180).max(180),
  latitude: z.number().finite().min(-85).max(85),
  sort_order: z.number().int().finite(),
});

const optionalTextSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val) => (val === undefined || val === "" ? null : val));

export const entryInputSchema = z
  .object({
    id: z.string().trim().min(1),
    stop_id: stopIdSchema,
    kind: entryKindSchema,
    file_name: z.string().trim().min(1),
    title: z.string().trim().min(1),
    subtitle: z.string().trim(),
    body_paragraphs: z.array(z.string().trim().min(1)),
    metrics: z.array(metricItemSchema),
    tags: z.array(z.string().trim().min(1)),
    period_label: optionalTextSchema,
    platform: optionalTextSchema,
    live_url: optionalSafeUrlSchema,
    repo_url: optionalSafeUrlSchema,
    repo_visibility: repoVisibilitySchema,
    featured_in_manifest: z.boolean(),
    published: z.boolean(),
    sort_order: z.number().int().finite(),
  })
  .superRefine((entry, ctx) => {
    if (entry.repo_visibility === "public" && !entry.repo_url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["repo_url"],
        message: "A valid repo_url is required when repo_visibility is public",
      });
    }
  });

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(1),
  preferred_name: z.string().trim().min(1),
  role_title: z.string().trim().min(1),
  tagline: z.string().trim().min(1),
  location: z.string().trim().min(1),
  availability: z.string().trim().min(1),
  bio_paragraphs: z.array(z.string().trim().min(1)),
  socials: z.object({
    email: z.string().trim().email(),
    github: safeUrlSchema,
    linkedin: safeUrlSchema,
    medium: safeUrlSchema,
    devto: safeUrlSchema,
  }),
  skills: z.array(skillGroupSchema),
});
