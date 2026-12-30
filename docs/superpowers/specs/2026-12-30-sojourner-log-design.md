# Sojourner: The Sojourner's Log — Design Specification

**Date:** 2026-12-30  
**Status:** Approved  
**Owner:** Inioluwa Daniel Osibajo  
**Target:** Rebuild of `https://inioluwaosibajo.vercel.app/`

---

## 1. Intent & Why

Rebuild Inioluwa Daniel Osibajo's portfolio as **Sojourner: The Sojourner's Log** — an interactive, curved world-map voyage paired with a one-click **Ship's Manifest** and a private **`/admin` Keeper Console**.

**Emotional North Star:** *"The art of giving a fuck."* Visitors should walk away in quiet awe of the craft — the curve of the chart, the tactile physics of the camera and drawer, the `@sojournerbuilds/mark` Waymark Ship gliding across projected coordinates, the typography, the optional sound chimes, the honesty of the writing, and the total absence of sloppy bugs. Every small detail proves how Inioluwa builds before anyone opens a single repository.

This rebuild also structurally eliminates every known issue from the original HTML mock (`inioluwa-earth-portfolio.html`) and all 16 audit tickets (`PORT-001`–`PORT-016`) documented in `C:\dev\triage-todo\portfolio\triage-tickets.md`.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Immersive curved-chart Voyage:** Seven ordered Stops across a curved equirectangular world chart, with free pan, zoom, hover, and search exploration available at any time.
- **`@sojournerbuilds/mark` Waymark Ship tracker:** The published `waymark` ship token sails smoothly across the chart as the moving tracker toward the visitor's active Stop.
- **Alive, disciplined motion:** Tactile choreography powered by `motion` (Framer Motion) and CSS transitions strictly obeying GPU-only properties, custom easing curves, springs for gestures/delight, pointer-gated hovers, and full `prefers-reduced-motion` support.
- **Single-source-of-truth Ship's Manifest (`/manifest`):** A clean, print/PDF-ready scannable index generated from the exact same database/seed records as the Voyage — zero data drift between views.
- **Private Keeper Console (`/admin`):** Mobile- and desktop-friendly Supabase Auth + RLS-protected CMS so Inioluwa can add, edit, publish/unpublish, and reorder projects, essays, research papers, experience entries, Ideas Lab notes, Stop narrations, and profile details without touching code or waiting on redeploys.
- **Full keyboard & accessibility floor:** The entire Voyage can be completed with a keyboard alone; WCAG AA+ contrast in light and dark themes; clean responsive behavior down to `360px` wide with safe-area insets.

### Non-Goals
- Public comments, visitor accounts, or multi-author CMS workflows.
- Heavy 3D WebGL globes (the signature curved-screen Canvas 2D projection from the mock is intentionally preserved).
- Displaying school grades/degree class or tying the portfolio to employer or collaborator names.
- Listing tutorial/CRUD filler apps or random Netlify subdomain demos (`PORT-013`).

### Anti-Goals
- Blocking full-screen preloaders (`PORT-010`).
- React hydration mismatches (`Minified React error #418`) or desktop/mobile responsive layout flips (`PORT-001`).
- Generic GitHub profile root buttons (`PORT-003`), stripped Medium article hex hashes (`PORT-004`), mismatched social URLs (`PORT-002`), conflicting dates or stale hardcoded counts (`PORT-006`), cropped/blank preview thumbnails (`PORT-007`), anonymous testimonials (`PORT-014`), or literal `"•"` characters inside `<li>` elements (`PORT-016`).
- Redrawing every country polygon or polling `getComputedStyle` on every animation frame on low-end phones.

---

## 3. Domain Vocabulary

Canonical terms and `_Avoid_` lists live in [`GLOSSARY.md`](../../../GLOSSARY.md):

- **Voyage** · **Stop** · **Log Entry** · **Passport Stamp** · **Voyage Finale** · **Ship's Manifest** · **Waymark Ship** · **Ideas Lab** · **Keeper**

Use these exact terms across code, schemas, UI copy, tests, and documentation.

---

## 4. Technical Approaches Considered & Selected

A plain single-file HTML architecture (like the initial mock) was ruled out immediately because it cannot support a live authenticated `/admin` Keeper Console or native React `@sojournerbuilds/mark` and `motion` integration.

| Option | Summary | Trade-offs | Status |
|---|---|---|---|
| **Option A: Next.js (App Router, TS, Tailwind) + Supabase (Postgres, Auth, RLS) + Motion + `@sojournerbuilds/mark` + D3 (`d3-geo`, `d3-array`, `topojson-client`, `world-atlas`) on Vercel** | Dedicated client module for the curved D3 + Canvas 2D chart and DOM-synced Waymark Ship. Single Supabase Postgres schema feeds both `/` and `/manifest` via a repository seam with a typed `SeedVoyageAdapter` fallback. Bespoke `/admin` console protected by single-Keeper allowlist + RLS, triggering instant `revalidatePath` on publish. | Requires a free Supabase project and 2 Vercel env vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) in exchange for instant phone/desktop publishing, full Sojourner design cohesion across `/admin`, and zero rebuild wait. | **Selected** |
| **Option B: Next.js + Git-Backed JSON/MDX CMS via GitHub API** | Content lives as typed repo files; `/admin` commits changes via GitHub API and triggers a Vercel redeploy. | Zero external DB and Git history, but every edit waits 30–60s for a redeploy, OAuth/conflict handling is brittle, and draft/reorder UX is weaker. | Rejected |
| **Option C: Next.js + Embedded Sanity Studio at `/admin`** | Sanity hosts schemas and editorial studio at `/admin`, queried into Next.js. | Strong out-of-the-box drafting UI, but adds a third-party SDK/schema layer and a generic admin interface that does not match Sojourner's craft or Inioluwa's existing Supabase muscle memory. | Rejected |

---

## 5. Visual, Typography, Theme & Motion System

### 5.1 Color Tokens
Preserves the mock's nautical parchment and midnight-chart palette, with light-mode text accents darkened to meet WCAG AA (`>= 4.5:1`, resolving `PORT-015`).

| Token | Light | Dark | Role |
|---|---|---|---|
| `--bg` | `#e9e4d6` | `#070d18` | Chart backdrop & shell ground |
| `--ink` | `#17263a` | `#eee6d2` | Primary copy & headings |
| `--mut` | `#4d5a70` | `#98a3b8` | Secondary labels & metadata |
| `--pan` | `#f8f5ec` | `#111b2c` | Detail panel, cards & controls |
| `--sea` | `#cfdbdc` | `#0e1f36` | Ocean fill on canvas |
| `--land` | `#b9ae91` | `#33445f` | Unselected landmass fill |
| `--brass` | `#734e0d` | `#d9ab55` | Text accents, links, active rules (`>= 4.5:1` on `--bg` and `--pan`) |
| `--brass-stroke` | `#8a5f14` | `#d9ab55` | Decorative route dashes, rings & non-text accents |
| `--line` | `#17263a2b` | `#eee6d226` | Hairline rules & graticule lines |

- Theme follows `prefers-color-scheme` by default and supports an explicit Light/Dark toggle setting `data-theme="light" | "dark"` on `<html>` (persisted in `localStorage`).
- **Hydration safety (`PORT-001`):** A tiny synchronous pre-paint inline `<script>` in `<head>` reads `localStorage.theme` and applies `data-theme` before first paint. `<html>` carries `suppressHydrationWarning`. No viewport-dependent JSX branches during SSR; responsive layout changes live in CSS media queries.

### 5.2 Typography
Loaded via `next/font/google`:
- **`Marcellus`** (weight `400`): Headings, wordmark, chapter narration, map pin labels, and the Voyage Finale title.
- **`Instrument Sans`** (weights `400`, `600`): Interface controls, Log Entry content, Ship's Manifest, and Keeper Console.
- Reading line length constrained below `80ch`, generous serif line-height (`~1.55`), sentence case across controls, no tracked ALL-CAPS eyebrow clutter, and no literal `"•"` characters inside `<li>` elements.

### 5.3 Motion System (`motion` + CSS)
We follow strict animation discipline across every transition:

- **Shared Easing Tokens:**
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` (entrances/exits)
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` (on-screen movement)
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` (panel & bottom sheet)
- **Hard Rules:**
  - Animate `transform` and `opacity` only (no `width`/`height`/`top`/`left`/`margin`/`padding` animations; in Motion use full `transform` strings when animating under load).
  - Never use `scale(0)` entrances (start from `scale(0.95)` + `opacity: 0`), never `ease-in`, never `transition: all`.
  - Keep routine UI transitions `<= 300ms`.
  - Gate hover motion with `@media (hover: hover) and (pointer: fine)` so touch devices never stick on hover.
  - Honor `prefers-reduced-motion: reduce` everywhere (`useReducedMotion()` + CSS media query): remove spatial movement/bobbing/typewriter sweeps while keeping calm opacity fades for comprehension.

- **Key Motion Moments:**
  1. **Waymark Ship Tracker (Approved — Option B):** Renders a crisp standalone rotating nautical ship SVG silhouette (`WaymarkShipSvg`) above the canvas oriented into its travel heading (`translate3d(x, y, 0) rotate(angleDeg)`) via direct DOM writes inside the canvas `requestAnimationFrame` loop (**zero React re-renders per frame**), with gentle sea bobbing as it eases toward the active Stop. The full upright `<SojournerToken variant="waymark" size={28} spinning={false} theme={resolvedTheme} />` compass dial from `@sojournerbuilds/mark` sits cleanly in the header so its cardinal labels (`N/NE/E/SE/S/SW/W/NW`) always stay readable. Under `prefers-reduced-motion: reduce`, the ship snaps directly to the active Stop with no bobbing.
  2. **Detail Panel (Desktop) & Bottom Sheet (`<700px`, `62%` height):** Animated via Motion `AnimatePresence` using `--ease-drawer`. On mobile, supports spring drag-to-dismiss (`{ type: "spring", duration: 0.45, bounce: 0.15 }`) with exit matching entry direction. Docked Log Entry rows enter with a tight `35ms` stagger.
  3. **Footer Stop Navigation:** Active Stop indicator uses Motion `layoutId="active-stop-indicator"` for a brass top rule gliding smoothly between the seven Stops.
  4. **Passport Stamp Impression (Delight Budget — Rare Achievement):** Opening the final unread published Log Entry of a Stop triggers a tactile stamp settlement (`scale(1.18) -> scale(1)` spring, `bounce: 0.22`) inside the footer Stop badge and panel header, paired with an optional arrival chime.
  5. **Course Banner & Overlays (Intro / Voyage Finale):** Opacity-driven transitions that obey `prefers-reduced-motion`. Overlays do not trap focus loops or leak keyboard shortcuts to the map behind them.
  6. **Web Audio Arrival Chimes:** Optional, **off by default**, toggled via the Sound button. Dual-oscillator synthesized chimes on sail, stamp unlock, and Voyage Finale (zero audio files).

---

## 6. Cartography & Rendering Architecture

Preserves the exact signature visual of the mock while fixing its rendering cost on low-end phones:

- **Curved Equirectangular Projection (Exact Port from Mock):**
  - Constants: `BEND = 0.22`, `TH = 1.1`, vertical slice `step = 3`, vertical frame factor `0.94`, camera base scale `Math.max(w / 6.3, h * 0.3) * (w < 700 ? 1.5 : 1)`.
  - Exact warp & inverse math:
    ```ts
    const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
    const tall = (n: number) => (1 + BEND * n * n) / (1 + BEND);
    const bend = ([x, y]: [number, number], w: number, h: number): [number, number] => {
      const u = clamp((x / w) * 2 - 1, -1, 1);
      const n = Math.sin(u * TH) / Math.sin(TH);
      return [((n + 1) * w) / 2, h / 2 + (y - h / 2) * tall(n)];
    };
    const unbend = (x: number, y: number, w: number, h: number): [number, number] => {
      const n = clamp((x / w) * 2 - 1, -1, 1);
      const u = Math.asin(n * Math.sin(TH)) / TH;
      return [((u + 1) * w) / 2, h / 2 + (y - h / 2) / tall(n)];
    };
    // Slice height: H = h * tall((x / w) * 2 - 1) * 0.94
    // Pin / ship screen position: x < 0 || x > w ? null : [bx, h / 2 + (by - h / 2) * 0.94]
    // Hit test unprojection: pr.invert(unbend(x, h / 2 + (y - h / 2) / 0.94, w, h))
    ```
  - Pins, labels, and the Waymark Ship render cleanly and unwarped above the sliced canvas.
- **Region Assignment (`classifyCountry`, Exact Port from Mock):**
  ```ts
  export function classifyCountry(feature: GeoJSON.Feature): StopId {
    const [x, y] = d3.geoCentroid(feature);
    const name = String(feature.properties?.name ?? "");
    if (y < -60) return "antarctica";
    if (name === "Turkey") return "asia";
    if (x < -30) return y > 7 ? "namerica" : "samerica";
    if ((x > 110 && y < -10) || (x > 130 && y < 0) || x > 155) return "oceania";
    if (x > 34 && x < 60 && y > 12 && y < 42) return "asia";
    if (x > -20 && x < 52 && y < 36) return "africa";
    if (x > -30 && x < 45 && y > 36) return "europe";
    return "asia";
  }
  ```
- **Bundled Map Data:** Bundle `world-atlas` (`countries-110m.json`) as a static local asset imported/bundled with the app — **zero runtime jsDelivr CDN dependency**, ensuring instant, reliable offline and Vercel loads.
- **Performance Optimization (Fixing Mock Issue #7):**
  - Resolve CSS custom properties into a cached JS palette object updated only on mount, explicit theme toggle, and `prefers-color-scheme` change — **zero `getComputedStyle()` calls inside `requestAnimationFrame`**.
  - Dirty-flag the offscreen `flat` canvas: re-render country polygons and graticule only when camera `(x, y, z)`, hovered Stop ID, active Stop index, viewport size, or theme changes. When idle (settled camera, no hover change), skip polygon fills and only run the lightweight slice copy, animated dashed route line, active pin pulse, and Waymark Ship transform. Stop `requestAnimationFrame` when the tab is hidden (`visibilitychange`) or when reduced motion is active and the camera has settled.
- **Keyboard & Screen-Reader Accessibility:**
  - `ArrowRight` advances Stops 1–7; pressing `ArrowRight` on Stop 7 opens the **Voyage Finale** (fixing mock issue #2).
  - `ArrowLeft` moves to the previous Stop (from Stop 1 returns to Whole Map; disabled cleanly behind overlays).
  - `Escape` follows predictable hierarchy: close active overlay (Intro or Finale) → close open Log Entry back to Stop list → close Detail Panel and return to Whole Map.
  - Arrow keys and `Escape` never move the map behind an open Intro or Finale overlay (fixing mock issue #3).
  - Intro and Finale overlays implement proper dialog semantics (`role="dialog"`, `aria-modal="true"`), trap Tab focus within the overlay, and restore focus to the triggering element on close.
  - A polite `aria-live="polite"` region announces the active Stop, search result count, and newly earned Passport Stamps.

---

## 7. Curated Content Inventory, Anonymization & Verified Truth

### 7.1 Anonymization & Tone Policy
- **Zero mentions of PicckR, Vissionnaire Tech Solution Ltd, or Joel anywhere** in seeded copy, metadata, or UI. Employer/collaborative engineering roles are framed strictly around domain, architecture, and measurable outcomes.
- Inioluwa's own products, open-source packages, and published writing remain named.
- **No school grades or degree class** anywhere on the site.
- **No placeholder `[bracketed]` text** left in shipped content.
- **Single source of truth for identity & socials (`PORT-002`):**
  - Name: `Inioluwa Daniel Osibajo` (short: `Inioluwa`)
  - Role: `Software Engineer & Web Developer`
  - Location: `Lagos, Nigeria`
  - Email: `inioluwaosibajo@gmail.com`
  - GitHub: `https://github.com/chubbyini`
  - LinkedIn: `https://www.linkedin.com/in/inioluwa-osibajo-b02231235/`
  - Medium: `https://medium.com/@inioluwaosibajo`
  - Dev.to: `https://dev.to/osibajo_inioluwa_74301be0`

### 7.2 The Seven Stops & Seeded Log Entries

| # | Stop | Region & Coords | Color | Chapter Narration |
|---|---|---|---|---|
| 1 | **Home projects** | Africa `[10, 6]` | `#e0a526` | Every voyage has a home port. Mine is Nigeria, where the problems are close enough to touch, starting with how people get around. |
| 2 | **Product work** | North America `[-100, 45]` | `#3f9e8f` | Out here, ideas meet real users. Sign-ins, dashboards, orders, deployments: the quiet work that keeps a product afloat. |
| 3 | **Writing** | Europe `[15, 50]` | `#8e7cc3` | Somewhere over this water I started keeping a log. The ship that sails through it took its cue from a novel. |
| 4 | **Research and AI** | Asia `[95, 35]` | `#d9604c` | Before the web apps, there was language. How do machines read us? I am still following that question. |
| 5 | **Experience** | Oceania `[135, -26]` | `#3d8fc4` | Nobody is born a navigator. First the internships, then a seat on a crew. |
| 6 | **Ideas lab** | South America `[-60, -15]` | `#5f9e48` | These shores are not built yet. I have marked them on the chart anyway. |
| 7 | **Say hello** | Antarctica `[20, -72]` | `#9fb8c6` | The far edge of the map. You made it. Now tell me where you are headed. |

**Stop 1 — Home projects (`africa`)**
- `convoy.md` — *Multi-service on-demand platform*: Ride-hailing as the first problem solved for Nigeria; customer and provider mobile + web apps, self-hosted Convex backend, Go dispatch service on Redis. Backend and frontend engineering. *(No public URL yet; omit collaborator name.)*
- `tumssoles.md` — *Footwear storefront & Admin CMS*: Mobile-first showroom and protected Supabase CMS for handcrafted leather footwear serving campus shoppers (Ages 16–25). Couple Set colour-matching builder, zero-login WhatsApp Bag checkout, and client-side WebP/JPEG compression before upload. Live: `https://tumsoles.vercel.app` · Public Repo: `https://github.com/chubbyini/tumsoles`.
- `sojourner-mark.md` — *`@sojournerbuilds/mark` & studio*: Zero-dependency nautical SVG/CSS waymark token (`0` runtime deps, `< 4kB` CSS, `prefers-reduced-motion` native) and data-aware Next.js App Router route veil — powering the Waymark Ship on this chart. Live: `https://www.npmjs.com/package/@sojournerbuilds/mark` · `repo_visibility: 'none'` (no standalone public repo URL published yet).
- `shopa.md` — *WhatsApp Commerce Platform*: Commerce infrastructure for Nigeria's informal markets — phone-generated WhatsApp storefronts, dynamic QR codes, and real-time analytics. Live: `https://shopa-gamma.vercel.app` · Private repo badge (no dead GitHub link).

**Stop 2 — Product work (`namerica`)**
- `hexspec.md` — *AI design-specification studio*: Builder-agnostic studio using Groq (`llama-3.3-70b-versatile`) with deterministic local fallback, 6 responsive sandboxed `<iframe>` templates on a 12-variable token contract, WCAG contrast guardrails (`AAA`/`AA`/`Fail`), compressed `?s=` `lz-string` share links, Resend email dispatch, and 43 Vitest tests. Live: `https://hexspec-hzyq.vercel.app/` · Private repo badge.
- `logistics-suite.md` — *Production logistics web & admin suite*: Merchant B2B ordering portal, fleet partner dispatch workspace, and operations admin platform. Dynamic row-and-column RBAC permission matrix, previous-to-ledger wallet audit trails, live WebSocket rider tracking, server-side search and paginated data grids, and Mapbox Geocoding v5→v6 migration achieving a `95% QA pass rate` at go-live. *(Anonymized — no employer name.)*
- `nature-nurture.md` — *Environmental NGO portal*: High-contrast advocacy and community outreach site built for fast loading on mobile networks (`WCAG AA`, `< 500kB` page weight). Live: `https://naturennurture.netlify.app/` · Private repo badge.
- `ikomchat.md` — *Real-time messaging app*: Multi-user Socket.io, Node.js, Express, and React chat platform with live rooms, presence indicators, and `< 100ms` latency. Live: `https://ikomrealtimechatapps.onrender.com` · Public Repo: `https://github.com/chubbyini/ikomrealtimechatapps`.

**Stop 3 — Writing (`europe`)**
- `crimson-uplink.md` — *Developer content engine*: Multi-user, bring-your-own-key developer content engine and NLP signal pipeline. Its name comes from *The Mech Touch*, and so does the Waymark Ship sailing across this chart *(fixes mock issue #1 — removes outdated "orbiting this globe" copy)*. Live: `https://crimsonuplink.vercel.app` · Public Repo: `https://github.com/chubbyini/crimson-uplink`.
- Six individual published essays (each with full verified canonical URL, date, read time, tags, and platform — fixing `PORT-004`; Keeper can add more directly via `/admin`):
  1. `optimizing-without-rsc-hype.md` — *Optimizing Performance Without Falling for the RSC Hype* (Dev.to, Sep 21, 2026) — `https://dev.to/osibajo_inioluwa_74301be0/optimizing-performance-without-falling-for-the-rsc-hype-46oo`
  2. `permission-matrix-rbac.md` — *The Permission Matrix: Rows, Columns, and the Cheat Code for Admin Roles* (Medium, Aug 11, 2026) — `https://medium.com/@inioluwaosibajo/the-permission-matrix-rows-columns-and-the-cheat-code-for-admin-roles-16995bca32bb`
  3. `zero-byte-design.md` — *Zero-Byte Design: How I Use Math to Generate Unique Storefronts Without a DB* (Medium, Mar 29, 2026) — `https://medium.com/@inioluwaosibajo/zero-byte-design-how-i-use-math-to-generate-unique-storefronts-without-a-db-47685cedce18`
  4. `whatsapp-economy.md` — *The WhatsApp Economy: Re-engineering E-commerce for Nigeria's Informal Markets* (Medium, Mar 21, 2026) — `https://medium.com/@inioluwaosibajo/the-whatsapp-economy-re-engineering-e-commerce-for-nigerias-informal-markets-70d2feb9c379`
  5. `storedna-hashing.md` — *StoreDNA: Using Deterministic Hashing to Eliminate Database Bloat* (Medium, Mar 21, 2026) — `https://medium.com/@inioluwaosibajo/storedna-using-deterministic-hashing-to-eliminate-database-bloat-53ec58b2d752`
  6. `dual-map-providers.md` — *I Refused to Pick a Map Provider. Here's the Architecture That Lets Me Use Both.* (Medium, Mar 11, 2026) — `https://medium.com/@inioluwaosibajo/i-refused-to-pick-a-map-provider-heres-the-architecture-that-lets-me-use-both-0b966c2aa2cc`
- `uplink-series/` — *Seven-part building-in-public series*: Prose-only overview entry documenting how Crimson Uplink was built (`live_url: null`, `repo_visibility: 'none'`). Individual installments can be published as standalone `essay` entries via `/admin` anytime.

**Stop 4 — Research and AI (`asia`)**
- `nlp-paper.pdf` — *Hybrid Zero-Shot NLP Pipeline for Text Summarization and Question Generation* — International Journal of Research and Innovation in Applied Science (IJRIAS), Vol. 10, Issue 7, pp. 342–354, **July 2025**. Dual-stage BERT (TextRank) + BART + T5 pipeline running on a single `12 GB GPU` without fine-tuning, achieving **`0.87 BERTScore F1`** and **`80% human-rated MCQ relevance`**. Link: `https://ideas.repec.org/a/bjf/journl/v10y2025i7p342-354.html`. *(Additional papers can be added via `/admin`.)*
- `how-llms-code.md` — *LLM explainer series*: Prose-only overview of the building-in-public series on how large language models operate in AI-assisted coding, starting from tokens and messages (`live_url: null`, `repo_visibility: 'none'`). Individual installments can be added via `/admin` as published.

**Stop 5 — Experience (`oceania`)**
Single source of truth for **both** Stop 5 and `/manifest`'s Experience & Education timelines. Stored as **one structured `entries` row per role or education record** (`kind = 'experience'` or `'education'`), with no duplicate JSON column in `profile_settings`. Employer names omitted per owner direction; no school grades or degree class.

*Experience entries (`kind = 'experience'`):*
1. `junior-swe-logistics.log` — *Junior Software Engineer — Logistics Platform* (`Jun 2026 – Present`)
2. `intern-swe-logistics.log` — *Software Engineering Intern — Logistics Platform* (`Dec 2025 – Jun 2026`)
3. `intern-affiliate-commerce.log` — *Software Developer Intern — Affiliate E-Commerce Platform* (`Mar 2025 – Dec 2025`)
4. `contractor-seasonal-web.log` — *Web Designer & Frontend Contractor — Seasonal* (`2025 – 2026`)
5. `intern-web-designer.log` — *Web Designer Intern* (`Aug 2024 – Nov 2024`)
6. `intern-network-it.log` — *Network & IT Intern* (`Aug 2023 – Feb 2024`)

*Education entries (`kind = 'education'`):*
7. `bsc-computer-science.edu` — *B.Sc. Computer Science* — Air Force Institute of Technology (AFIT), Kaduna (`Graduated Sep 2025`, **no grades/class**)
8. `nysc-service.edu` — *National Youth Service Corps (NYSC)* — Secondary Educator, Economics & Business Studies (`2026`)

*(On the map panel, Stop 5 groups rows visually under Experience and Education while keeping each row individually openable and stampable. On `/manifest`, the exact same rows render as chronological timeline items.)*

**Stop 6 — Ideas lab (`samerica`)**
- `football-manager.idea` — *Club management sim*: Solo idea for a Football Manager-style simulation built in Next.js.
- `notis-panel.idea` — *One home for notifications*: Android app idea consolidating every notification into one mission control.
- `inventory.idea` — *Reorder alerts for retailers*: Phone barcode scanning, low-stock alerts, and supplier reorder emails for small shops.
- *(Living stop — Keeper can add, promote, or retire ideas anytime via `/admin`.)*

**Stop 7 — Say hello (`antarctica`)**
Synthesized directly from `profile_settings` — **no duplicated rows in `entries`**, guaranteeing `/admin/profile` is the sole source of truth for bio, role, location, availability, and verified socials:
- `about.md` *(virtual view of `profile_settings.bio_paragraphs`)* — Inioluwa Daniel Osibajo, a software engineer and web developer in Lagos, Nigeria who thinks in whole systems — building responsive web apps, tactile interfaces, and dependable tools.
- `contact.txt` *(virtual view of `profile_settings.socials` + `availability`)* — Direct verified links (Email, GitHub, LinkedIn `b02231235`, Medium, Dev.to) plus a direct link to the **Ship's Manifest**.

*(Both virtual views still receive stable IDs — `profile:about` and `profile:contact` — so visitors can open them and earn Stop 7's Passport Stamp identically to every other Stop.)*

*(Dropped per `PORT-013` & `PORT-014`: Showroom CMS & Admin random Netlify subdomains, Zustand CRUD Store, Full-Stack Thinkboard, Codebooks Mock Server API, anonymous "Engineering Lead" quote, hyper-specific "1.7+ Years in Tech", and name-dropping copy.)*

---

## 8. Routes, User Flows & Protected `/admin` Keeper Console

### 8.1 `/` — The Curved World Chart
- **Header:** Compact static `<SojournerToken size={28} spinning={false} />` mark + `Sojourner` wordmark, tagline (hidden `<700px`), live search input (`#q` filtering Stop title, Log Entry file name, subtitle, body, and stack tags), Light/Dark theme toggle, and **Manifest** link (`/manifest`).
- **Main Stage:** Full-bleed curved Canvas 2D world map + GPU-tracked `WaymarkShip` overlay.
  - Top-left: Current Stop readout (`aria-live="polite"`).
  - Top-right: Sound toggle (`Sound off` / `Sound on`, `aria-pressed`).
  - Bottom-left (hidden `<700px`): Zoom `+`, `−`, and `Whole map`.
  - Right rail (`min(360px, calc(100% - 24px))`; bottom sheet `62%` height `<700px`): Detail Panel displaying chapter narration (typewriter effect disabled under reduced motion), docked Log Entries with opened state, and rich entry detail view (paragraphs, metrics pills, stack tags, live link, public repo link OR `"Private repo"` badge, next entry button).
- **Footer:** 7 numbered Stop buttons with Motion `layoutId` active brass bar and Passport Stamp checkmarks (`✓ Stamped`), Previous button, live `X of 7 passport stamps` readout, and Next / Start / Finale button.
- **Overlays:**
  - **Intro (`role="dialog"`):** *"The Sojourner's Log"* with `Begin the voyage` and `Explore the map freely`. Skipped automatically when loading with a deep link like `#europe` or `#asia`.
  - **Voyage Finale (`role="dialog"`):** Accurate session summary reporting *actual* Stops visited this visit, files opened this visit, and total Passport Stamps earned overall (fixing mock issues #4 & #5). Actions: `Get in touch` (mailto/contact), `View Ship's Manifest` (`/manifest`), `Sail again`, and `Stay on the map`.
- **Dual Tracking State:**
  - Persistent `localStorage.sojourner_seen`: JSON array of opened Log Entry IDs powering **Passport Stamps** across visits.
  - Ephemeral React session state (`sessionVisitedStops`, `sessionOpenedEntries`): tracks this visit only so the Voyage Finale never claims the visitor read chapters they skipped or counts old visits as new.

### 8.2 `/manifest` — The Ship's Manifest
- Server-rendered, clean editorial layout built from the **exact same** `VoyageRepository` data as `/`.
- Print/PDF button (`window.print()`) paired with clean `@media print` rules.
- Dynamically derived summary counts (published builds, published essays, research papers, Stops) — **never stale hardcoded strings** (`PORT-006`).
- Sections: Header & verified socials, Summary, Experience Timeline (clean non-overlapping chronology), Curated Featured Builds (with real live links, public repo links, or private repo labels), Published Writing (all canonical Medium/Dev.to links intact), Research Papers (with RePEc link & benchmarks), Education (**no grades/class**), Technical Skills, and a clean link back to `/`.
- Semantic list styling via CSS `::marker` / `list-disc` — **zero literal `"•"` characters inside `<li>`** (`PORT-016`).

### 8.3 `/admin` — Protected Keeper Console
- Single-Keeper authentication via Supabase Auth (`/admin/login`, email/password, no public sign-up). Authorization enforced server-side via `requireKeeper()`, verifying `auth.uid()` exists in `public.admin_users`.
- `/admin`: Dashboard showing published vs. draft counts per Stop and one-click quick-add triggers (`+ New Project`, `+ New Essay`, `+ New Paper`, `+ New Idea`).
- `/admin/entries`, `/admin/entries/new`, `/admin/entries/[id]`: Full CRUD editor supporting:
  - Stop assignment & Log Entry `kind` (`project | essay | paper | experience | education | idea`)
  - File name (e.g., `new-paper.pdf`), title, subtitle
  - Structured multi-paragraph body editor (plain paragraphs with simple inline links — no dangerous raw HTML injection)
  - Impact metrics (`{ label, value }[]` repeatable rows)
  - Stack / topic tags
  - Live URL, Repo URL + Repo Visibility (`public | private | none`)
  - Date / period label (e.g., `July 2025`, `Jun 2026 – Present`)
  - `featured_in_manifest` toggle, `published` toggle, and numeric `sort_order`
- `/admin/stops`: Edit Stop titles, narration chapters, accent colors, and `[lng, lat]` coordinates.
- `/admin/profile`: Edit name, tagline, availability, bio paragraphs, social links, and skills groups. *(Feeds Stop 7's virtual `about.md` / `contact.txt` views and `/manifest` directly; education and experience live under Stop 5 entries.)*
- Every mutation runs through Zod-validated Next.js Server Actions calling `revalidatePath("/")` and `revalidatePath("/manifest")` immediately upon success.
- **Unconfigured-env graceful behavior:** If `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` are absent, `/` and `/manifest` transparently serve the complete verified `SeedVoyageAdapter` dataset, and `/admin` displays a clear setup screen listing the **2 required env vars** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) — no service-role key is required because RLS + Keeper session cookies authorize mutations. *(Optional `NEXT_PUBLIC_SITE_URL` may be set for canonical OpenGraph URLs.)*

---

## 9. Data Model, Deep Modules & Supabase Schema

### 9.1 Deep Module Seams
- `src/domain/`: Pure TypeScript domain types (`VoyageData`, `Stop`, `LogEntry`, `ProfileSettings`, `StampStatus`), Zod schemas, passport-stamp calculation, session-finale summary computation, and search filtering. Zero React or DB imports.
- `src/lib/cartography/`: Pure map projection, `bend()`/`unbend()`, `classifyCountry()`, `hitTestStop()`, and camera easing math. Fully testable in Vitest without a browser DOM.
- `src/lib/repository/`: Defines the `VoyageRepository` interface with two concrete adapters:
  - `SeedVoyageAdapter` — returns the complete verified TypeScript dataset (guarantees local dev, CI, and previews work offline).
  - `SupabaseVoyageAdapter` — reads/writes Supabase Postgres with RLS and graceful fallback logging.
- `src/components/voyage/`: `VoyageChart` (Canvas 2D + dirty-flag renderer + `WaymarkShip` DOM sync), `VoyageShell`, `DetailPanel`, `StopBar`, `OverlayDialog`, `SoundController`.
- `src/components/manifest/`: Print-clean Server Component view rendering the Ship's Manifest from `VoyageData`.
- `src/components/admin/`: Auth-guarded Keeper Console forms and tables styled with Sojourner tokens.

### 9.2 Supabase Postgres Schema & RLS

```sql
create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.stops (
  id text primary key,
  sort_order integer not null,
  title text not null,
  region_name text not null,
  headline text not null,
  narration text not null,
  color text not null,
  longitude double precision not null,
  latitude double precision not null,
  updated_at timestamptz not null default now()
);

create table public.entries (
  id text primary key,
  stop_id text not null references public.stops(id) on delete cascade,
  kind text not null check (kind in ('project','essay','paper','experience','education','idea')),
  file_name text not null,
  title text not null,
  subtitle text not null,
  body_paragraphs text[] not null default '{}',
  metrics jsonb not null default '[]',
  tags text[] not null default '{}',
  period_label text,
  platform text,
  live_url text,
  repo_url text,
  repo_visibility text not null default 'none' check (repo_visibility in ('public','private','none')),
  featured_in_manifest boolean not null default false,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index entries_stop_sort_idx on public.entries (stop_id, sort_order) where published = true;

create table public.profile_settings (
  id integer primary key default 1 check (id = 1),
  full_name text not null,
  preferred_name text not null,
  role_title text not null,
  tagline text not null,
  location text not null,
  availability text not null,
  bio_paragraphs text[] not null default '{}',
  socials jsonb not null,
  skills jsonb not null default '[]',
  updated_at timestamptz not null default now()
);
```

*(Note on naming: `/admin` route path and `public.admin_users` SQL table are intentional technical conventions; all domain/UI copy refers to the owner as the **Keeper**.)*

- **RLS Policies:**
  - Enable RLS on all 4 tables.
  - Public `SELECT` allowed on `stops`, `profile_settings`, and `entries` where `published = true`.
  - Authenticated Keeper (`exists (select 1 from public.admin_users where user_id = (select auth.uid()))`) gets full `SELECT`, `INSERT`, `UPDATE`, and `DELETE` across `stops`, `entries`, and `profile_settings`.
  - `admin_users` allows only self-read (`user_id = (select auth.uid())`), seeded manually via Supabase SQL Editor (zero public mutation route).

---

## 10. Verification & Ticket Resolution Matrix

### Original Mock Known Issues
| Issue | Prevention / Fix |
|---|---|
| `crimson-uplink.md` references "orbiting this globe" | Rewritten to reference the Waymark Ship sailing this chart |
| Right Arrow on Stop 7 skips Finale | `ArrowRight` on Stop 7 explicitly triggers the Voyage Finale |
| Arrow keys move map behind Intro/Finale; no focus trap/Escape | Dialog keyboard gate + focus trap + `Escape` close handler + focus restoration |
| Finale claims all 7 chapters followed even if skipped | Session state tracks actual Stops visited this visit; Finale copy reflects reality |
| Finale file count includes previous visits | Session state tracks entries opened this visit separately from persistent `localStorage` stamps |
| Chapter-title / overlay fade ignores reduced motion | All CSS & Motion transitions honor `prefers-reduced-motion` |
| Every frame redraws countries & calls `getComputedStyle` | Cached palette object + dirty-flagged offscreen canvas + pause on hidden tab |

### Portfolio Triage Tickets (`PORT-001`–`PORT-016`)
| Ticket | Resolution |
|---|---|
| `PORT-001` | Pre-paint theme script + `suppressHydrationWarning` + CSS-only responsive layout (zero React `#418`) |
| `PORT-002` | Single `profile_settings.socials` source with verified LinkedIn `b02231235` |
| `PORT-003` | Exact public repo URLs (`tumsoles`, `crimson-uplink`, `ikomrealtimechatapps`); `"Private repo"` badge on private builds |
| `PORT-004` | Exact Medium/Dev.to canonical URLs including trailing hex hashes shared between `/` and `/manifest` |
| `PORT-005` | Canonical identities: `Crimson Uplink` = developer content engine; `Shopa` = WhatsApp Commerce Platform |
| `PORT-006` | Clean non-overlapping dates, IJRIAS = `July 2025`, dynamic counts derived from live entries |
| `PORT-007` | No cropped/blank screenshots; chart-first editorial entry presentation + live `@sojournerbuilds/mark` Waymark Ship |
| `PORT-008` | Clean display labels and explicit slugs; no malformed browser-bar string-mangling |
| `PORT-009` | Hand-crafted, project-specific copy for every seeded entry including `@sojournerbuilds/mark` |
| `PORT-010` | No blocking full-screen preloader; subtle non-spinning header mark + sailing Waymark Ship |
| `PORT-011` | Clean full-sentence summaries with safe CSS word-boundary wrapping; no floating widget covering text |
| `PORT-012` | Focused header/footer controls and clean responsive wrapping across mobile and desktop |
| `PORT-013` | Dropped random Netlify subdomains, CRUD/tutorial filler, and `"Render hosted"` uptime fluff |
| `PORT-014` | Removed anonymous quote, `"1.7+ Years in Tech"`, and name-dropping bio copy |
| `PORT-015` | Light-mode `--brass` text darkened to `#734e0d` (`>= 4.5:1` contrast on `#e9e4d6` and `#f8f5ec`) |
| `PORT-016` | Semantic CSS `::marker` / `list-disc` on `/manifest`; zero literal `"•"` text in `<li>` |

### Automated & Manual Verification Floor
- **Vitest unit/domain tests:** cartography projection round-trip (`bend`/`unbend`), `classifyCountry`, passport-stamp & session-finale math, search filtering, Zod validation schemas, and `SeedVoyageAdapter` integrity (no dead root GitHub URLs, no employer names, no grades, no duplicate IDs).
- **Production build & lint:** `npm run lint && npx tsc --noEmit && npm test && npm run build`.
- **Browser QA (desktop `1440x900` & mobile `360x800`):** Light and dark modes, zero console/hydration errors, complete keyboard-only Voyage through Finale, search + zoom + sound toggle, bottom-sheet drag/dismiss, `/manifest` print preview, and `/admin` unconfigured fallback notice.

---

## 11. Designer Calls Made & Left to the Builder

### Calls Made (Review While Reading)
1. **Light-mode brass text darkened to `#734e0d`:** Preserves the exact warm brass identity while meeting WCAG AA (`>= 4.5:1`) against `#e9e4d6` and `#f8f5ec`. Decorative map strokes keep `#8a5f14`.
2. **Bundled `world-atlas` locally:** Eliminates the runtime jsDelivr CDN dependency so the chart loads deterministically offline and on Vercel.
3. **Separate persistent vs. session tracking:** `localStorage` remembers Passport Stamps across visits while in-memory session state feeds the Voyage Finale so numbers are always honest.
4. **Structured paragraphs + metadata in Postgres:** Easier to validate with Zod, safer against XSS than raw HTML strings, and renders cleanly on both `/` and `/manifest`.
5. **Typed `SeedVoyageAdapter` fallback:** Keeps the entire public portfolio and Vitest suite working before Supabase credentials are wired up.
6. **Non-overlapping career chronology:** Reflects your exact guidance — affiliate e-commerce internship ends Dec 2025 where the logistics internship begins, seasonal work labeled seasonal, no company/collaborator names, no school grades.
7. **Waymark Ship as rotating SVG overlay + upright `@sojournerbuilds/mark` dial in header (Option B):** A standalone nautical ship silhouette rotates smoothly into its heading above the canvas via direct `translate3d` / `rotate` DOM writes (zero React re-renders per frame), while the full upright `@sojournerbuilds/mark` `waymark` dial anchors the header with readable cardinal labels.
8. **Strict single source of truth for Stop 5 & Stop 7:** `profile_settings` is the sole home for bio, socials, and skills (Stop 7 renders `about.md` / `contact.txt` as virtual views with stable stamp IDs); Stop 5 `entries` (`kind = 'experience' | 'education'`, one row per role/credential) is the sole home for career and education timelines on both `/` and `/manifest`.
9. **Two required Supabase env vars only (no service-role key):** RLS + Keeper session cookies via `@supabase/ssr` authorize all `/admin` writes without exposing or requiring `SUPABASE_SERVICE_ROLE_KEY`.
10. **Exact projection & region boundaries ported from mock:** Embedded verbatim in §6 (`BEND = 0.22`, `TH = 1.1`, `bend()`/`unbend()`, `classifyCountry()`).
11. **Series & package link honesty:** `uplink-series/` and `how-llms-code.md` seed as prose-only overview entries expandable via `/admin`; `sojourner-mark.md` links to npm with `repo_visibility: 'none'` until a public repo URL is provided.

### Left to the Builder
- Exact file/component decomposition within the agreed `src/` seams.
- Exact Supabase SSR helper setup (`@supabase/ssr`) and middleware route protection pattern for `/admin`.
- Specific Vitest test case organization and Playwright smoke script layout.
- Exact `supabase/migrations/0001_init.sql` and `supabase/seed.sql` generation scripts (derived from `SeedVoyageAdapter` so seed data never forks).
