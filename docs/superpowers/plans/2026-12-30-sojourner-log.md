# Sojourner: The Sojourner's Log — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `https://inioluwaosibajo.vercel.app/` as **Sojourner: The Sojourner's Log** — an interactive curved world-map portfolio with a rotating Waymark Ship tracker, Motion choreography, a single-source Ship's Manifest (`/manifest`), and a Supabase-protected Keeper Console (`/admin`).

**Architecture:** Next.js 15 App Router renders server-fetched `VoyageData` from a single `VoyageRepository` seam (`SupabaseVoyageAdapter` with graceful fallback to `SeedVoyageAdapter`) into both the curved Canvas 2D Voyage stage (`/`) and the print-clean Ship's Manifest (`/manifest`). Protected `/admin` routes use `@supabase/ssr` cookie sessions checked against `public.admin_users`, mutating Postgres through Zod-validated Server Actions that immediately revalidate `/` and `/manifest`.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Motion (`motion`), `@sojournerbuilds/mark`, D3 (`d3-array`, `d3-geo`, `topojson-client`, `world-atlas`), Zod, `@supabase/supabase-js`, `@supabase/ssr`, Vitest, React Testing Library.

**Spec:** [`docs/superpowers/specs/2026-12-30-sojourner-log-design.md`](../specs/2026-12-30-sojourner-log-design.md) · [`GLOSSARY.md`](../../../GLOSSARY.md)

## Global Constraints

- **Palette tokens (light / dark):**
  - Light: `--bg: #e9e4d6`, `--ink: #17263a`, `--mut: #4d5a70`, `--pan: #f8f5ec`, `--sea: #cfdbdc`, `--land: #b9ae91`, `--brass: #734e0d`, `--brass-stroke: #8a5f14`, `--line: #17263a2b`.
  - Dark: `--bg: #070d18`, `--ink: #eee6d2`, `--mut: #98a3b8`, `--pan: #111b2c`, `--sea: #0e1f36`, `--land: #33445f`, `--brass: #d9ab55`, `--brass-stroke: #d9ab55`, `--line: #eee6d226`.
- **Fonts (`next/font/google`):** `Marcellus` (weight `400`) and `Instrument Sans` (weights `400`, `600`).
- **Motion discipline:** animate `transform` and `opacity` only; `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`; never `scale(0)` (start from `scale(0.95)` + `opacity: 0`); never `ease-in`; never `transition: all`; routine UI transitions `<= 300ms`; hover gated by `@media (hover: hover) and (pointer: fine)`; full `prefers-reduced-motion` support (`useReducedMotion()` + CSS media query).
- **Waymark Ship (Option B):** standalone rotating nautical ship SVG (`WaymarkShipSvg`) positioned above the canvas via direct DOM `style.transform = translate3d(...) rotate(...)` inside the canvas `requestAnimationFrame` loop (zero React re-renders per frame); full upright `<SojournerToken variant="waymark" size={28} spinning={false} theme={resolvedTheme} />` in the header. Zero blocking full-screen preloader (`PORT-010`).
- **Projection constants verbatim:** `BEND = 0.22`, `TH = 1.1`, vertical slice `step = 3`, frame factor `0.94`, base scale `Math.max(w / 6.3, h * 0.3) * (w < 700 ? 1.5 : 1)`. Bundled local `world-atlas/countries-110m.json` (zero runtime CDN). Cached palette object (zero `getComputedStyle` inside `requestAnimationFrame`). Dirty-flagged offscreen flat canvas; pause rAF on `visibilitychange` hidden or settled reduced-motion frame.
- **Anonymization & truth rules:** zero mentions of `PicckR`, `Vissionnaire`, or `Joel` anywhere; zero school grades or degree class (`Second Class`, `2:1`, `GPA`, `CGPA`); LinkedIn is `https://www.linkedin.com/in/inioluwa-osibajo-b02231235/`; IJRIAS publication date is `July 2025`; zero generic `https://github.com/chubbyini` project repo links; full Medium hex hashes intact; zero `[bracketed]` placeholders; zero literal `"•"` characters inside `<li>`.
- **Single source of truth:** `profile_settings` owns bio, socials, role, tagline, availability, and skills (Stop 7 synthesizes virtual `about.md` and `contact.txt` with IDs `profile:about` and `profile:contact`). Stop 5 `entries` (`kind: 'experience' | 'education'`, one row per role/credential) owns both Stop 5 and `/manifest` timelines.
- **Supabase env vars:** exactly 2 required env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`; no service-role key). Optional `NEXT_PUBLIC_SITE_URL` for canonical metadata.
- **Domain language:** use exact terms from `GLOSSARY.md` (`Voyage`, `Stop`, `Log Entry`, `Passport Stamp`, `Voyage Finale`, `Ship's Manifest`, `Waymark Ship`, `Ideas Lab`, `Keeper`). Technical route `/admin` and table `public.admin_users` remain intentional exceptions.

## Review Focus

1. **Unsafe external URLs (`javascript:`, `data:`) submitted through `/admin`:** `safeUrlSchema` must accept only `https:`, `http:`, or `mailto:` and reject script/data schemes (pinned in Task 2 & Task 7).
2. **Stop with zero published Log Entries:** `isStopStamped` must return `false` rather than vacuously `true` when a Stop has no published entries (pinned in Task 2).
3. **Supabase configured in env but Postgres unreachable / query fails:** `SupabaseVoyageAdapter` must log a server warning and fall back to `SeedVoyageAdapter` instead of throwing a 500 on `/` or `/manifest` (pinned in Task 3).
4. **Zero-width or unmeasured canvas (`w = 0, h = 0`) during mount/resize:** projection math and `ChartRenderer` must guard against `NaN` and division-by-zero (pinned in Task 4).
5. **Corrupt JSON or throwing `localStorage` (private browsing):** persistent stamp loader/saver must recover cleanly with an empty `Set` and never break rendering or hydration (pinned in Task 5).

## File Structure Map

```text
c:/dev/sojournerworld/
├── package.json, tsconfig.json, next.config.ts, postcss.config.mjs, vitest.config.ts
├── src/
│   ├── domain/
│   │   ├── types.ts                  # StopId, EntryKind, LogEntry, Stop, ProfileSettings, VoyageData
│   │   ├── schemas.ts                # Zod schemas including safeUrlSchema
│   │   ├── voyage.ts                 # virtual Stop 7 entries, stamp math, finale summary, search, manifest view
│   │   └── voyage.test.ts
│   ├── lib/
│   │   ├── theme.ts                  # Theme preference parser, pre-paint init script, palette reader
│   │   ├── theme.test.ts
│   │   ├── cartography/
│   │   │   ├── projection.ts         # BEND/TH warp, bend, unbend, classifyCountry, camera easing, hitTest
│   │   │   ├── chart-renderer.ts     # Dirty-flag offscreen flat canvas, slice warp, cached palette
│   │   │   ├── world-data.ts         # Static import of world-atlas/countries-110m.json + TopoJSON decode
│   │   │   └── projection.test.ts
│   │   ├── repository/
│   │   │   ├── types.ts              # VoyageRepository interface
│   │   │   ├── seed-data.ts          # Verified anonymized Stops, Entries, ProfileSettings
│   │   │   ├── seed-adapter.ts       # SeedVoyageAdapter
│   │   │   ├── supabase-adapter.ts   # SupabaseVoyageAdapter with graceful fallback
│   │   │   ├── index.ts              # getVoyageRepository() factory
│   │   │   └── seed-data.test.ts
│   │   └── supabase/
│   │       ├── env.ts                # isSupabaseConfigured() + public env readers
│   │       ├── server.ts             # @supabase/ssr server client (async cookies)
│   │       ├── client.ts             # @supabase/ssr browser client
│   │       └── guard.ts              # requireKeeper() checking public.admin_users
│   ├── components/
│   │   ├── voyage/
│   │   │   ├── sound.ts              # Web Audio dual-oscillator arrival/stamp/finale chimes
│   │   │   ├── stamp-storage.ts      # Safe localStorage.sojourner_seen load/save
│   │   │   ├── waymark-ship-svg.tsx  # Option B standalone rotating ship silhouette
│   │   │   ├── voyage-chart.tsx      # Canvas host, ResizeObserver, drag/wheel, rAF ship DOM sync
│   │   │   ├── detail-panel.tsx      # Right rail / 62% mobile bottom sheet w/ spring drag-to-dismiss
│   │   │   ├── stop-bar.tsx          # 7 numbered Stop buttons w/ layoutId brass rule & stamp spring
│   │   │   ├── overlay-dialog.tsx    # Focus-trapped Intro & Voyage Finale dialogs
│   │   │   ├── voyage-shell.tsx      # Client orchestrator (keyboard, search, hash, session vs persistent)
│   │   │   └── voyage-shell.test.tsx
│   │   ├── manifest/
│   │   │   ├── manifest-view.tsx     # Server Component print-clean Ship's Manifest
│   │   │   ├── print-button.tsx      # Client window.print() button
│   │   │   └── manifest-view.test.tsx
│   │   └── admin/
│   │       ├── setup-notice.tsx      # Shows exact 2 required Supabase env vars when unconfigured
│   │       ├── entry-form.tsx        # Repeatable metrics, tags, URL/repo visibility, paragraphs editor
│   │       ├── stop-form.tsx         # Edit Stop title, narration, color, coordinates
│   │       ├── profile-form.tsx      # Edit bio, role, tagline, availability, socials, skills
│   │       ├── admin-nav.tsx         # Minimal Sojourner-styled Keeper navigation
│   │       └── entry-form.test.tsx
│   └── app/
│       ├── globals.css               # Tailwind v4 + exact light/dark tokens + motion & reduced-motion CSS
│       ├── layout.tsx                # Marcellus + Instrument Sans, pre-paint theme script, @sojournerbuilds/mark CSS
│       ├── page.tsx                  # Server Component feeding VoyageData into VoyageShell
│       ├── manifest/page.tsx         # Server Component Ship's Manifest
│       └── admin/
│           ├── layout.tsx            # Checks env; renders SetupNotice if unconfigured
│           ├── actions.ts            # Zod-validated requireKeeper() Server Actions + revalidatePath
│           ├── actions.test.ts
│           ├── login/page.tsx        # Email/password Supabase Auth login (no sign-up)
│           ├── page.tsx              # Keeper overview w/ counts per Stop & quick-add buttons
│           ├── entries/page.tsx      # Entries list grouped by Stop
│           ├── entries/new/page.tsx  # New Log Entry form
│           ├── entries/[id]/page.tsx # Edit/delete Log Entry form
│           ├── stops/page.tsx        # Edit all 7 Stops
│           └── profile/page.tsx      # Edit ProfileSettings
└── supabase/
    ├── migrations/0001_init.sql      # admin_users, stops, entries, profile_settings + RLS + index
    └── seed.sql                      # Generated from src/lib/repository/seed-data.ts
```

---

### Task 1: Project Scaffold, Design Tokens, Fonts & Pre-Paint Theme Guard

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `vitest.setup.ts`, `eslint.config.mjs`
- Create: `src/lib/theme.ts`
- Create: `src/app/globals.css`
- Create: `src/app/layout.tsx`
- Test: `src/lib/theme.test.ts`

**Interfaces:**
- Produces:
  - `export type ThemePreference = "system" | "light" | "dark";`
  - `export type ResolvedTheme = "light" | "dark";`
  - `export const THEME_STORAGE_KEY = "sojourner_theme";`
  - `export function parseThemePreference(raw: string | null | undefined): ThemePreference;`
  - `export function resolveTheme(pref: ThemePreference, prefersDark: boolean): ResolvedTheme;`
  - `export const THEME_INIT_SCRIPT: string;` (synchronous inline `<script>` setting `document.documentElement.dataset.theme` before first paint)

- [ ] **Step 1: Initialize git repo & scaffold Next.js 15 + dependencies**

Run:
```powershell
git init; npm init -y
npm install next@^15.3.0 react@^19.0.0 react-dom@^19.0.0 motion @sojournerbuilds/mark d3-array@^3.2.4 d3-geo@^3.1.1 topojson-client@^3.1.0 world-atlas@^2.0.2 zod@^3.24.0 @supabase/supabase-js @supabase/ssr
npm install -D typescript@^5.7.0 @types/node@^22.0.0 @types/react@^19.0.0 @types/react-dom@^19.0.0 @types/d3-array @types/d3-geo @types/topojson-client tailwindcss@^4.0.0 @tailwindcss/postcss@^4.0.0 eslint@^9.0.0 eslint-config-next@^15.3.0 vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event tsx
```
Configure `package.json` scripts: `dev`, `build`, `start`, `lint`, `test: "vitest run"`, `test:watch: "vitest"`, `typecheck: "tsc --noEmit"`, `seed:sql: "tsx scripts/generate-seed-sql.ts"`. Configure `tsconfig.json` (`strict: true`, `resolveJsonModule: true`, `@/*` → `./src/*`), `next.config.ts` (`transpilePackages: ["@sojournerbuilds/mark"]`), `postcss.config.mjs` (`@tailwindcss/postcss`), `vitest.config.ts` (`jsdom`, `@/` alias, `vitest.setup.ts`).

- [ ] **Step 2: Write failing test `src/lib/theme.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { THEME_INIT_SCRIPT, parseThemePreference, resolveTheme } from "./theme";

describe("theme helpers", () => {
  it("parses valid preferences and defaults invalid values to system", () => {
    expect(parseThemePreference("dark")).toBe("dark");
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("system")).toBe("system");
    expect(parseThemePreference("sepia")).toBe("system");
    expect(parseThemePreference(null)).toBe("system");
  });

  it("resolves theme against prefersDark only when set to system", () => {
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  it("emits a pre-paint script that reads sojourner_theme inside try/catch", () => {
    expect(THEME_INIT_SCRIPT).toContain("sojourner_theme");
    expect(THEME_INIT_SCRIPT).toContain("data-theme");
    expect(THEME_INIT_SCRIPT).toContain("try{");
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/lib/theme.test.ts`
Expected: FAIL — cannot resolve `./theme`.

- [ ] **Step 4: Implement `src/lib/theme.ts`, `src/app/globals.css`, and `src/app/layout.tsx`**

- `src/lib/theme.ts`: implement exact exported constants/functions above.
- `src/app/globals.css`: `@import "tailwindcss";`, exact Global Constraints color tokens on `:root`, `@media (prefers-color-scheme: dark)` (`:root:not([data-theme=light])`), `:root[data-theme=dark]`, motion easing vars (`--ease-out`, `--ease-in-out`, `--ease-drawer`), font families (`--font-display`, `--font-sans`), `:focus-visible` brass outline, `@media (hover: hover) and (pointer: fine)` hover guard helpers, `@media (prefers-reduced-motion: reduce)` calm overrides, safe-area inset padding, and clean `@media print` rules for `/manifest`.
- `src/app/layout.tsx`: import `@sojournerbuilds/mark/token.css`, `globals.css`, load `Marcellus` (`400`, variable `--font-marcellus`) and `Instrument_Sans` (`400`, `600`, variable `--font-instrument-sans`) via `next/font/google`, set `suppressHydrationWarning` on `<html lang="en">`, inject `THEME_INIT_SCRIPT` synchronously in `<head>`, and set honest metadata (`title: "Sojourner — The Sojourner's Log"`).

- [ ] **Step 5: Run test and verify pass**

Run: `npx vitest run src/lib/theme.test.ts`
Expected: PASS (3/3).

- [ ] **Step 6: Commit**

```powershell
git add package.json package-lock.json tsconfig.json next.config.ts postcss.config.mjs vitest.config.ts vitest.setup.ts eslint.config.mjs src/lib/theme.ts src/lib/theme.test.ts src/app/globals.css src/app/layout.tsx
git commit -m "feat: scaffold Next.js 15 app, theme tokens, fonts, and Vitest"
```

---

### Task 2: Domain Types, Zod Schemas & Pure Voyage Engine

**Files:**
- Create: `src/domain/types.ts`
- Create: `src/domain/schemas.ts`
- Create: `src/domain/voyage.ts`
- Test: `src/domain/voyage.test.ts`

**Interfaces:**
- Produces:
  - Types in `src/domain/types.ts`: `StopId` (`"africa" | "namerica" | "europe" | "asia" | "oceania" | "samerica" | "antarctica"`), `EntryKind` (`"project" | "essay" | "paper" | "experience" | "education" | "idea"`), `RepoVisibility` (`"public" | "private" | "none"`), `MetricItem` (`{ label: string; value: string }`), `SkillGroup` (`{ group: string; items: string[] }`), `SocialLinks` (`{ email: string; github: string; linkedin: string; medium: string; devto: string }`), `Stop`, `LogEntry`, `ProfileSettings`, `VoyageEntryView` (LogEntry + optional `isVirtual: boolean` for Stop 7), `VoyageData` (`{ stops: Stop[]; entries: LogEntry[]; profile: ProfileSettings }`), `ManifestProjection`, `FinaleSummary`.
  - Schemas in `src/domain/schemas.ts`: `safeUrlSchema`, `optionalSafeUrlSchema`, `stopUpdateSchema`, `entryInputSchema`, `profileUpdateSchema`.
  - Functions in `src/domain/voyage.ts`:
    - `export function buildVirtualProfileEntries(profile: ProfileSettings): VoyageEntryView[];` (returns `profile:about` and `profile:contact` for Stop 7 `antarctica`)
    - `export function getEntriesForStop(data: VoyageData, stopId: StopId, opts?: { includeUnpublished?: boolean }): VoyageEntryView[];`
    - `export function isStopStamped(entries: readonly Pick<VoyageEntryView, "id">[], seenIds: ReadonlySet<string>): boolean;`
    - `export function countPassportStamps(data: VoyageData, seenIds: ReadonlySet<string>): number;`
    - `export function searchVoyageEntries(data: VoyageData, query: string): Array<{ stop: Stop; entry: VoyageEntryView }>;`
    - `export function buildFinaleSummary(data: VoyageData, seenIds: ReadonlySet<string>, sessionVisitedStops: ReadonlySet<StopId>, sessionOpenedIds: ReadonlySet<string>): FinaleSummary;`
    - `export function buildManifestProjection(data: VoyageData): ManifestProjection;`

- [ ] **Step 1: Write failing test `src/domain/voyage.test.ts`**

Cover:
- `safeUrlSchema`: accepts `https://`, `http://`, `mailto:`; rejects `javascript:alert(1)`, `data:text/html,<script>`, and bare strings.
- `entryInputSchema`: rejects `repo_visibility: "public"` when `repo_url` is empty, rejects invalid hex colors in `stopUpdateSchema`.
- `isStopStamped`: returns `false` when `entries` is empty *(Review Focus #2)*, `false` when partial, `true` only when every entry ID is in `seenIds`.
- `buildVirtualProfileEntries`: returns `profile:about` (`about.md`) and `profile:contact` (`contact.txt`) synthesized from `profile`.
- `buildFinaleSummary`: distinguishes `sessionStopsVisited` / `sessionFilesOpened` from persistent `totalStamps` / `totalStops` and flags `followedAllChapters: true` only when all 7 Stops were visited in the session.
- `searchVoyageEntries`: matches Stop title, file name, subtitle, body paragraphs, and tags case-insensitively; empty query returns `[]`.
- `buildManifestProjection`: groups published `experience`, `education`, `featuredProjects`, `essays`, `papers` with dynamically computed `counts` matching actual row counts (no hardcoded numbers).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/voyage.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement `src/domain/types.ts`, `src/domain/schemas.ts`, and `src/domain/voyage.ts`**

Pure TypeScript only — zero React, Next.js, or Supabase imports. `buildManifestProjection` filters to `published === true`, separates `experience` and `education` (ordered by `sort_order`), selects `featured_in_manifest` projects, and derives counts directly from the filtered arrays.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run src/domain/voyage.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/domain/types.ts src/domain/schemas.ts src/domain/voyage.ts src/domain/voyage.test.ts
git commit -m "feat: add domain types, Zod validation, and pure voyage logic"
```

---

### Task 3: Verified Seed Data, Repository Seam & Supabase Schema

**Files:**
- Create: `src/lib/repository/types.ts`
- Create: `src/lib/repository/seed-data.ts`
- Create: `src/lib/repository/seed-adapter.ts`
- Create: `src/lib/repository/supabase-adapter.ts`
- Create: `src/lib/repository/index.ts`
- Create: `supabase/migrations/0001_init.sql`
- Create: `scripts/generate-seed-sql.ts`
- Create: `supabase/seed.sql` (generated)
- Test: `src/lib/repository/seed-data.test.ts`

**Interfaces:**
- Consumes: `VoyageData`, `Stop`, `LogEntry`, `ProfileSettings` from `@/domain/types`
- Produces:
  - `export interface VoyageRepository { getVoyageData(opts?: { includeUnpublished?: boolean }): Promise<VoyageData>; }`
  - `export const SEED_VOYAGE_DATA: VoyageData;`
  - `export class SeedVoyageAdapter implements VoyageRepository`
  - `export class SupabaseVoyageAdapter implements VoyageRepository` (constructor accepts `clientFactory` + `fallback: VoyageRepository`)
  - `export function getVoyageRepository(): VoyageRepository;`

- [ ] **Step 1: Write failing test `src/lib/repository/seed-data.test.ts`**

Assert every content, anonymization, and fallback invariant from the spec:
- Exactly 7 Stops in voyage order (`africa`, `namerica`, `europe`, `asia`, `oceania`, `samerica`, `antarctica`).
- Zero duplicate Stop or Entry IDs; Stop 7 has zero raw `entries` rows (virtual views come from `profile_settings`).
- Serialized `SEED_VOYAGE_DATA` contains **none** of: `/picckr/i`, `/vissionnaire/i`, `/\bjoel\b/i`, `/second class/i`, `/\b2:1\b/`, `/orbiting this globe/i`, `/\[add /i`, `/1\.7\+/`, `/emil kowalski/i`, `/boisterous-smakager/i`, `/chipper-quokka/i`, literal `"•"`.
- LinkedIn equals `https://www.linkedin.com/in/inioluwa-osibajo-b02231235/`.
- No project entry has `repo_url === "https://github.com/chubbyini"` or `"https://github.com/chubbyini/"`; `sojourner-mark.md` has `repo_visibility: "none"` and npm URL; `tumssoles.md`, `crimson-uplink.md`, and `ikomchat.md` point to exact public repos.
- All 6 published essays have full canonical URLs (Medium entries end with 12-char hex hash).
- `nlp-paper.pdf` contains `July 2025`, `0.87 BERTScore F1`, `80%`, `12 GB GPU`, and RePEc URL.
- Stop 5 contains 6 `experience` rows (non-overlapping chronology: affiliate ends `Dec 2025`, logistics intern `Dec 2025 – Jun 2026`, junior SWE `Jun 2026 – Present`, seasonal labeled `Seasonal`) and 2 `education` rows.
- `SupabaseVoyageAdapter` returns fallback `SeedVoyageAdapter` data and calls `console.warn` when the Supabase client throws or returns an error *(Review Focus #3)*.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/repository/seed-data.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement repository seam, `seed-data.ts`, `0001_init.sql`, and `generate-seed-sql.ts`**

- `seed-data.ts`: encode all 7 Stops and verified Log Entries verbatim from Spec §7.2 (Stop 1: `convoy.md`, `tumssoles.md`, `sojourner-mark.md`, `shopa.md`; Stop 2: `hexspec.md`, `logistics-suite.md`, `nature-nurture.md`, `ikomchat.md`; Stop 3: `crimson-uplink.md`, 6 essays with exact hex-hash URLs, `uplink-series/`; Stop 4: `nlp-paper.pdf`, `how-llms-code.md`; Stop 5: 6 `experience` rows + 2 `education` rows; Stop 6: `football-manager.idea`, `notis-panel.idea`, `inventory.idea`; Stop 7: virtual views only from `profile_settings`).
- `supabase-adapter.ts`: maps snake_case Postgres rows to `VoyageData`; wraps queries in `try/catch` and falls back to `SeedVoyageAdapter` if any error occurs or if `stops` is empty.
- `supabase/migrations/0001_init.sql`: exact SQL schema from Spec §9.2 (`admin_users`, `stops`, `entries` with `kind in ('project','essay','paper','experience','education','idea')`, `profile_settings` without `education` column, index, RLS enabled on all 4 tables, public read policies on published data, Keeper `admin_users` allowlist write policies).
- `scripts/generate-seed-sql.ts`: generates idempotent `INSERT ... ON CONFLICT DO UPDATE` SQL in `supabase/seed.sql` directly from `SEED_VOYAGE_DATA` so seed SQL never forks.

- [ ] **Step 4: Generate `supabase/seed.sql` and run test**

Run: `npm run seed:sql; npx vitest run src/lib/repository/seed-data.test.ts`
Expected: `supabase/seed.sql` written cleanly; Vitest PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/repository/ supabase/migrations/0001_init.sql supabase/seed.sql scripts/generate-seed-sql.ts
git commit -m "feat: add verified seed data, repository seam, and Supabase schema"
```

---

### Task 4: Curved Cartography Projection, Bundled Map Data & Dirty-Flag Canvas Renderer

**Files:**
- Create: `src/lib/cartography/projection.ts`
- Create: `src/lib/cartography/world-data.ts`
- Create: `src/lib/cartography/chart-renderer.ts`
- Test: `src/lib/cartography/projection.test.ts`

**Interfaces:**
- Consumes: `StopId`, `Stop` from `@/domain/types`
- Produces:
  - Constants & functions in `projection.ts`: `BEND = 0.22`, `TH = 1.1`, `SLICE_STEP = 3`, `FRAME_FACTOR = 0.94`, `Camera` (`{ x: number; y: number; z: number }`), `clamp`, `tall(n: number): number`, `bend(point: [number, number], w: number, h: number): [number, number]`, `unbend(x: number, y: number, w: number, h: number): [number, number]`, `baseScale(w: number, h: number): number`, `projectToScreen(point: [number, number], w: number, h: number): [number, number] | null`, `unprojectFromScreen(x: number, y: number, w: number, h: number): [number, number]`, `classifyCountry(feature: GeoJSON.Feature): StopId`, `easeCamera(current: Camera, target: Camera, factor: number): Camera`, `cameraForStop(stop: Stop, w: number, h: number): Camera`, `DEFAULT_CAMERA`.
  - `world-data.ts`: `export interface ClassifiedCountry { feature: GeoJSON.Feature; stopId: StopId; }`, `export function getWorldCountries(): ClassifiedCountry[];` (loads bundled `world-atlas/countries-110m.json` statically via `topojson-client`).
  - `chart-renderer.ts`: `export interface ChartPalette { bg: string; ink: string; pan: string; sea: string; land: string; brassStroke: string; line: string; }`, `export function readPaletteFromDocument(): ChartPalette;`, `export class ChartRenderer` (dirty-flagged offscreen flat canvas, `resize(w, h, dpr)`, `setPalette(palette)`, `renderFrame(state)`, `hitTest(x, y, stops): StopId | null`, `projectStopPin(stop, w, h): [number, number] | null`, `projectShip(shipLngLat, w, h): [number, number] | null`).

- [ ] **Step 1: Write failing test `src/lib/cartography/projection.test.ts`**

Cover:
- `bend()` followed by `unbend()` round-trips within `< 0.5px` across center, left edge, right edge, top, and bottom of a `1440x900` viewport.
- Zero-dimension guard (`w = 0` or `h = 0`): `bend`, `unbend`, `projectToScreen`, `unprojectFromScreen`, and `baseScale` return finite numbers / `null` — zero `NaN` *(Review Focus #4)*.
- `classifyCountry`: Turkey → `"asia"`, Russia-centroid → `"asia"`, Nigeria → `"africa"`, USA → `"namerica"`, Brazil → `"samerica"`, Australia → `"oceania"`, Antarctica → `"antarctica"`, France → `"europe"`.
- `cameraForStop`: shifts longitude right on desktop (`w > 700`) so the right rail doesn't cover the active Stop; shifts latitude down on mobile (`w < 700`) so the 62% bottom sheet doesn't cover it; clamps latitude within `[-60, 55]`.
- `getWorldCountries`: decodes bundled `world-atlas/countries-110m.json` into `> 170` features, each with a valid `StopId` (no network fetch).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/cartography/projection.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement `projection.ts`, `world-data.ts`, and `chart-renderer.ts`**

Port the exact `BEND = 0.22`, `TH = 1.1`, `tall`, `bend`, `unbend`, `classifyCountry`, and `baseScale` math verbatim from Spec §6. In `ChartRenderer`:
- Re-render the offscreen `flat` canvas only when dirty (`cam`, `hov`, `curStopId`, `w`, `h`, `dpr`, `palette` changed).
- On every frame copy `3px` vertical slices onto the visible canvas, draw animated dashed route line, straight unwarped pins (with stamp checkmark `✓` or Stop index), active pulse ring (skipped under reduced motion), and Stop labels (`w > 700 || active || hovered`).
- Never call `getComputedStyle()` inside `renderFrame`.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run src/lib/cartography/projection.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/cartography/
git commit -m "feat: add curved D3 cartography projection and dirty-flag canvas renderer"
```

---

### Task 5: Interactive Voyage Stage, Option B Waymark Ship, Motion Choreography & Accessibility

**Files:**
- Create: `src/components/voyage/sound.ts`
- Create: `src/components/voyage/stamp-storage.ts`
- Create: `src/components/voyage/waymark-ship-svg.tsx`
- Create: `src/components/voyage/voyage-chart.tsx`
- Create: `src/components/voyage/detail-panel.tsx`
- Create: `src/components/voyage/stop-bar.tsx`
- Create: `src/components/voyage/overlay-dialog.tsx`
- Create: `src/components/voyage/voyage-shell.tsx`
- Modify: `src/app/page.tsx`
- Test: `src/components/voyage/voyage-shell.test.tsx`

**Interfaces:**
- Consumes: `VoyageData`, `Stop`, `VoyageEntryView` from `@/domain/types`; pure helpers from `@/domain/voyage`; `ChartRenderer`, `readPaletteFromDocument` from `@/lib/cartography/*`; `SojournerToken` from `@sojournerbuilds/mark/tokens`; `getVoyageRepository` from `@/lib/repository`.
- Produces:
  - `loadSeenIds(): Set<string>` and `saveSeenIds(ids: ReadonlySet<string>): void` using key `"sojourner_seen"` with full `try/catch` recovery.
  - `createSoundController()` (`toggle()`, `isEnabled()`, `playSail(stopIndex)`, `playStamp()`, `playFinale()`).
  - `<VoyageShell data={VoyageData} />` mounted by Server Component `src/app/page.tsx`.

- [ ] **Step 1: Write failing test `src/components/voyage/voyage-shell.test.tsx`**

Mock `<canvas>` `getContext` minimally (no network/WebGL required) and verify:
- Corrupt `localStorage.sojourner_seen = "{broken"` or throwing `getItem` recovers cleanly to `0 of 7 passport stamps` without crashing *(Review Focus #5)*.
- Intro dialog renders initially with `Begin the voyage` and `Explore the map freely`; pressing `ArrowRight` while Intro is open does **not** advance the Voyage behind it.
- Clicking `Begin the voyage` opens Stop 1 (`Home projects`) and shows its docked Log Entries; opening all entries at a Stop increments the Passport Stamp counter to `1 of 7 passport stamps` and persists to `localStorage.sojourner_seen`.
- Pressing `ArrowRight` on Stop 7 opens the **Voyage Finale** dialog reporting exact session stops visited & session files opened (distinct from prior `localStorage` visits).
- Pressing `Escape` inside Finale closes it; pressing `Escape` inside an open Log Entry returns to the Stop list; pressing `Escape` at the Stop list closes the panel and returns to Whole Map.
- Search input filters across Stops, file names, subtitles, body, and tags; clicking a result navigates and opens that entry.
- Deep link hash (e.g., `#europe`) skips Intro and jumps directly to Writing.
- Header renders the upright `@sojournerbuilds/mark` dial (`aria-label="Sojourner Builds mark"`), Theme toggle button, and link to `/manifest`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/voyage/voyage-shell.test.tsx`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement all `src/components/voyage/*` components and `src/app/page.tsx`**

Key craft & motion details:
- **`waymark-ship-svg.tsx` (Option B):** crisp standalone nautical ship SVG silhouette (hull, mast, forward-swept sail, brass pennant) sized ~`32x24px` with `pointer-events: none` and `transform-origin: center`.
- **`voyage-chart.tsx`:** hosts `<canvas>` + `<WaymarkShipSvg ref={shipRef} />` overlay. Inside rAF, smoothly eases ship `[lng, lat]` toward active Stop (defaulting near `[7, 4.8]`), computes travel heading via `Math.atan2`, applies gentle vertical bobbing (`Math.sin(t / 20) * 3`), and writes `shipRef.current.style.transform = translate3d(${x}px, ${y}px, 0) rotate(${deg}deg)` directly (**zero React re-renders per frame**). Pauses rAF when `document.hidden` is true or when reduced-motion camera has settled. Handles pointer drag, wheel zoom (`0.8`–`4`), hover cursor/tooltip, and updates cached palette on `MutationObserver` (`data-theme` change) or `prefers-color-scheme` media listener.
- **`detail-panel.tsx`:** Motion `AnimatePresence` right rail (`min(360px, calc(100% - 24px))`) turning into a `62%` height bottom sheet below `700px` using `--ease-drawer`; spring drag-to-dismiss on mobile (`{ type: "spring", duration: 0.45, bounce: 0.15 }`); `35ms` stagger on Log Entry buttons; calm typewriter effect for narration (instant under `useReducedMotion()`); rich Log Entry view showing paragraphs, metric pills, tags, Live link, Public Repo link OR `"Private repo"` badge (never root GitHub URL), and Next Entry button.
- **`stop-bar.tsx`:** 7 numbered Stop buttons with Motion `layoutId="active-stop-indicator"` sliding brass top rule, spring stamp impression (`scale(1.18)` → `scale(1)`, `bounce: 0.22`) when a Stop becomes stamped, Previous button, stamp counter, Next / Finale button.
- **`overlay-dialog.tsx`:** `role="dialog" aria-modal="true"`, Tab focus trap, `Escape` dismissal, focus restoration, reduced-motion safe fade.
- **`voyage-shell.tsx`:** header (`<SojournerToken variant="waymark" size={28} spinning={false} theme={resolvedTheme} />`, `Sojourner` wordmark, tagline hidden `<700px`, search `#q`, Theme toggle, `Manifest` link), polite `aria-live` announcer, course banner (`Setting course for ...`), sound toggle (off by default), zoom controls (`+`, `−`, `Whole map`, hidden `<700px`), dual persistent vs. session state.
- **`src/app/page.tsx`:** Server Component calling `getVoyageRepository().getVoyageData()`, passing `VoyageData` to `<VoyageShell />`.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run src/components/voyage/voyage-shell.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/components/voyage/ src/app/page.tsx
git commit -m "feat: build interactive curved Voyage stage, Option B Waymark Ship, and Motion UI"
```

---

### Task 6: Single-Source Ship's Manifest (`/manifest`) & Print Layout

**Files:**
- Create: `src/components/manifest/manifest-view.tsx`
- Create: `src/components/manifest/print-button.tsx`
- Create: `src/app/manifest/page.tsx`
- Test: `src/components/manifest/manifest-view.test.tsx`

**Interfaces:**
- Consumes: `VoyageData` from `@/domain/types`, `buildManifestProjection` from `@/domain/voyage`, `getVoyageRepository` from `@/lib/repository`.
- Produces: `<ManifestView data={VoyageData} />` and route `/manifest`.

- [ ] **Step 1: Write failing test `src/components/manifest/manifest-view.test.tsx`**

Verify:
- Dynamically renders exact derived counts matching `buildManifestProjection(SEED_VOYAGE_DATA)`.
- Renders Experience timeline (6 roles, non-overlapping chronology), Education (2 rows, zero grades/class), Featured Builds (with real live links, public repo links, and `"Private repo"` labels for private builds), Published Writing (all 6 essays with full Medium hex-hash URLs), Research Papers (`July 2025`, `0.87 BERTScore F1`, RePEc link), Technical Skills, and return link to `/`.
- Zero `<li>` elements contain a literal `"•"` character (`PORT-016`).
- Zero employer/collaborator names (`PicckR`, `Vissionnaire`, `Joel`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/manifest/manifest-view.test.tsx`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement `manifest-view.tsx`, `print-button.tsx`, and `src/app/manifest/page.tsx`**

Clean editorial typography (`Marcellus` headings, `Instrument Sans` body, `< 80ch` line length), semantic `list-disc` / `::marker` bullets, print-hidden toolbar (`Return to Chart` + `Print / Save PDF`), and crisp light-on-white `@media print` styles.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run src/components/manifest/manifest-view.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/components/manifest/ src/app/manifest/page.tsx
git commit -m "feat: add single-source print-clean Ship's Manifest route"
```

---

### Task 7: Supabase SSR Clients, Keeper Guard & Validated Server Actions

**Files:**
- Create: `src/lib/supabase/env.ts`
- Create: `src/lib/supabase/server.ts`
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/guard.ts`
- Create: `src/app/admin/actions.ts`
- Test: `src/app/admin/actions.test.ts`

**Interfaces:**
- Consumes: `entryInputSchema`, `stopUpdateSchema`, `profileUpdateSchema` from `@/domain/schemas`; `createServerSupabaseClient` from `@/lib/supabase/server`.
- Produces:
  - `export function isSupabaseConfigured(): boolean;`
  - `export function getSupabasePublicEnv(): { url: string; anonKey: string } | null;`
  - `export async function createServerSupabaseClient(): Promise<SupabaseClient>;`
  - `export function createBrowserSupabaseClient(): SupabaseClient;`
  - `export async function requireKeeper(): Promise<{ userId: string; email: string | null }>;` (throws/redirects when unauthenticated or not in `public.admin_users`)
  - Server Actions in `src/app/admin/actions.ts`: `upsertEntryAction`, `deleteEntryAction`, `toggleEntryPublishedAction`, `updateStopAction`, `updateProfileAction`, `signInKeeperAction`, `signOutKeeperAction` — each returning `{ ok: true } | { ok: false; error: string }`, validating via Zod, calling `requireKeeper()`, and triggering `revalidatePath("/")` and `revalidatePath("/manifest")`.

- [ ] **Step 1: Write failing test `src/app/admin/actions.test.ts`**

Mock `@/lib/supabase/guard`, `@/lib/supabase/server`, and `next/cache` (`revalidatePath`):
- Rejects unauthenticated / non-Keeper calls without touching DB or calling `revalidatePath`.
- Rejects `javascript:alert(1)` in `live_url` or `repo_url` *(Review Focus #1)*.
- Rejects `repo_visibility: "public"` with empty `repo_url`.
- Accepts valid `entryInputSchema` payload, upserts snake_case row to `entries`, and calls both `revalidatePath("/")` and `revalidatePath("/manifest")`.
- `updateStopAction` validates hex color & lat/lng bounds, updates `stops`, and revalidates `/` and `/manifest`.
- `updateProfileAction` validates socials with `safeUrlSchema`, updates `profile_settings` row `id = 1`, and revalidates `/` and `/manifest`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/app/admin/actions.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement `src/lib/supabase/*` and `src/app/admin/actions.ts`**

Follow Next.js 15 async `cookies()` pattern with `@supabase/ssr`. Zero service-role keys anywhere — mutations rely strictly on the authenticated Keeper session cookie and RLS policies from `0001_init.sql`.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run src/app/admin/actions.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/lib/supabase/ src/app/admin/actions.ts src/app/admin/actions.test.ts
git commit -m "feat: add Supabase SSR helpers, Keeper guard, and validated admin actions"
```

---

### Task 8: Protected `/admin` Keeper Console UI & Unconfigured Setup Notice

**Files:**
- Create: `src/components/admin/setup-notice.tsx`
- Create: `src/components/admin/admin-nav.tsx`
- Create: `src/components/admin/entry-form.tsx`
- Create: `src/components/admin/stop-form.tsx`
- Create: `src/components/admin/profile-form.tsx`
- Create: `src/app/admin/layout.tsx`
- Create: `src/app/admin/login/page.tsx`
- Create: `src/app/admin/page.tsx`
- Create: `src/app/admin/entries/page.tsx`
- Create: `src/app/admin/entries/new/page.tsx`
- Create: `src/app/admin/entries/[id]/page.tsx`
- Create: `src/app/admin/stops/page.tsx`
- Create: `src/app/admin/profile/page.tsx`
- Test: `src/components/admin/entry-form.test.tsx`

**Interfaces:**
- Consumes: Server Actions from `@/app/admin/actions`, `isSupabaseConfigured` from `@/lib/supabase/env`, `requireKeeper` from `@/lib/supabase/guard`, `getVoyageRepository` from `@/lib/repository`, `Stop` / `LogEntry` / `ProfileSettings` from `@/domain/types`.
- Produces: complete mobile-friendly `/admin` Keeper Console styled with Sojourner tokens and graceful `<SetupNotice />` when env vars are missing.

- [ ] **Step 1: Write failing test `src/components/admin/entry-form.test.tsx`**

Verify:
- Renders fields for Stop, kind (`project | essay | paper | experience | education | idea`), file name, title, subtitle, multi-paragraph body, repeatable metrics (`label` + `value`), tags, live URL, repo URL + visibility, period label, `featured_in_manifest`, `published`, and `sort_order`.
- Adding and removing metric rows works cleanly.
- Submitting calls the provided `onSubmit` action handler with normalized structured data and surfaces validation errors inline when required fields or URLs are invalid.
- `<SetupNotice />` explicitly lists both required env vars (`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`) and states no service-role key is needed.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/admin/entry-form.test.tsx`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement `src/components/admin/*` and `src/app/admin/**`**

- `layout.tsx`: when `!isSupabaseConfigured()`, renders `<SetupNotice />` immediately (never throws a Supabase init error).
- `login/page.tsx`: clean email/password Keeper sign-in form with no public sign-up option.
- `page.tsx`: Keeper overview displaying published vs. draft counts per Stop + quick-add links (`+ New Project`, `+ New Essay`, `+ New Paper`, `+ New Idea`).
- `entries/*`: filterable list grouped by Stop, publish toggle, edit/create/delete forms.
- `stops/page.tsx`: inline editable forms for all 7 Stops (title, narration, accent color, `[lng, lat]`).
- `profile/page.tsx`: edit name, role, tagline, availability, bio paragraphs, socials, and skill groups.

- [ ] **Step 4: Run test to verify pass**

Run: `npx vitest run src/components/admin/entry-form.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/components/admin/ src/app/admin/
git commit -m "feat: build protected Keeper Console UI and unconfigured setup screen"
```

---

### Task 9: Full Quality Gate & Live Browser QA Verification

**Files:**
- Modify: any defect uncovered during lint, typecheck, build, or visual QA.

- [ ] **Step 1: Run full static & unit test suite**

Run:
```powershell
npm run lint; npx tsc --noEmit; npm test; npm run build
```
Expected: All 4 commands exit `0` with zero errors and zero hydration/TS warnings.

- [ ] **Step 2: Start production server & verify live in browser (desktop `1440x900` & mobile `360x800`)**

Start `npm run start` as a daemon, then run visual & interactive QA across both viewports in both light and dark modes:
- Zero console errors and zero React hydration warnings (`#418`).
- Curved world chart renders cleanly; Waymark Ship glides & rotates smoothly between Stops while header `<SojournerToken />` dial stays upright and sharp.
- Complete keyboard-only Voyage (`Begin the voyage` → `ArrowRight` through Stops 1–7 → `ArrowRight` opens Voyage Finale → `Escape` closes).
- Mobile `360x800`: bottom sheet renders at `62%` height with working drag-to-dismiss; tagline & zoom buttons hidden cleanly; zero horizontal overflow.
- `/manifest`: print-clean layout, dynamically derived counts, zero literal `"•"` in `<li>`, all outbound essay/paper/project links accurate.
- `/admin`: unconfigured `<SetupNotice />` renders cleanly listing `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Verify contrast of light-mode `--brass` (`#734e0d`) against `#e9e4d6` and `#f8f5ec` (`>= 4.5:1`).

- [ ] **Step 3: Stop daemon & commit any polish fixes**

Clean up any running dev/start server task, commit any targeted fixes if made, and report full verification results.
