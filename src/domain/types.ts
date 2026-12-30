export type StopId =
  | "africa"
  | "namerica"
  | "europe"
  | "asia"
  | "oceania"
  | "samerica"
  | "antarctica";

export type EntryKind =
  | "project"
  | "essay"
  | "paper"
  | "experience"
  | "education"
  | "idea";

export type RepoVisibility = "public" | "private" | "none";

export interface MetricItem {
  label: string;
  value: string;
}

export interface SkillGroup {
  group: string;
  items: string[];
}

export interface SocialLinks {
  email: string;
  github: string;
  linkedin: string;
  medium: string;
  devto: string;
}

export interface Stop {
  id: StopId;
  sort_order: number;
  title: string;
  region_name: string;
  headline: string;
  narration: string;
  color: string;
  longitude: number;
  latitude: number;
}

export interface LogEntry {
  id: string;
  stop_id: StopId;
  kind: EntryKind;
  file_name: string;
  title: string;
  subtitle: string;
  body_paragraphs: string[];
  metrics: MetricItem[];
  tags: string[];
  period_label: string | null;
  platform: string | null;
  live_url: string | null;
  repo_url: string | null;
  repo_visibility: RepoVisibility;
  featured_in_manifest: boolean;
  published: boolean;
  sort_order: number;
}

export interface VoyageEntryView extends Omit<LogEntry, "kind"> {
  kind: EntryKind | "profile";
  isVirtual?: boolean;
}

export interface ProfileSettings {
  full_name: string;
  preferred_name: string;
  role_title: string;
  tagline: string;
  location: string;
  availability: string;
  bio_paragraphs: string[];
  socials: SocialLinks;
  skills: SkillGroup[];
}

export interface VoyageData {
  stops: Stop[];
  entries: LogEntry[];
  profile: ProfileSettings;
}

export interface ManifestProjection {
  profile: ProfileSettings;
  experience: LogEntry[];
  education: LogEntry[];
  featuredProjects: LogEntry[];
  essays: LogEntry[];
  papers: LogEntry[];
  counts: {
    stops: number;
    featuredProjects: number;
    essays: number;
    papers: number;
    experienceRoles: number;
  };
}

export interface FinaleSummary {
  sessionStopsVisited: number;
  sessionFilesOpened: number;
  totalStops: number;
  totalStamps: number;
  followedAllChapters: boolean;
}
