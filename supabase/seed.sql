-- Auto-generated from src/lib/repository/seed-data.ts via `npm run seed:sql`.
-- Do not edit manually; update seed-data.ts and re-run `npm run seed:sql`.

begin;

-- Profile settings (singleton id = 1)
insert into public.profile_settings (
  id, full_name, preferred_name, role_title, tagline, location, availability,
  bio_paragraphs, socials, skills, updated_at
) values (
  1,
  'Inioluwa Daniel Osibajo',
  'Inioluwa',
  'Software Engineer & Web Developer',
  'Charting resilient web systems from Lagos',
  'Lagos, Nigeria',
  'Open to full-time software engineering roles and select product builds',
  array['Inioluwa Daniel Osibajo is a software engineer and web developer in Lagos, Nigeria who thinks in whole systems — building responsive web apps, tactile interfaces, and dependable tools.', 'Across production logistics platforms, commerce infrastructure for informal markets, developer tooling, and published NLP research, the focus stays consistent: ship software that respects real users, constrained networks, and clear architecture.']::text[],
  '{"email":"inioluwaosibajo@gmail.com","github":"https://github.com/chubbyini","linkedin":"https://www.linkedin.com/in/inioluwa-osibajo-b02231235/","medium":"https://medium.com/@inioluwaosibajo","devto":"https://dev.to/osibajo_inioluwa_74301be0"}'::jsonb,
  '[{"group":"Languages","items":["TypeScript","JavaScript","Python","Go","SQL","HTML","CSS"]},{"group":"Frontend & UI","items":["Next.js","React","Tailwind CSS","Canvas 2D","D3 Geo","Motion","WCAG Accessibility"]},{"group":"Backend & Data","items":["Node.js","Express","Convex","Supabase","PostgreSQL","Redis","Socket.io","REST & WebSockets"]},{"group":"AI, Maps & Tooling","items":["BERT / BART / T5","Groq API","Mapbox Geocoding","Vitest","Git","Vercel"]}]'::jsonb,
  now()
)
on conflict (id) do update set
  full_name = excluded.full_name,
  preferred_name = excluded.preferred_name,
  role_title = excluded.role_title,
  tagline = excluded.tagline,
  location = excluded.location,
  availability = excluded.availability,
  bio_paragraphs = excluded.bio_paragraphs,
  socials = excluded.socials,
  skills = excluded.skills,
  updated_at = now();

-- Stops (7 voyage chapters)
insert into public.stops (
  id, sort_order, title, region_name, headline, narration, color, longitude, latitude, updated_at
) values (
  'africa',
  1,
  'Home projects',
  'Africa',
  'Home ground: what I build from Nigeria',
  'Every voyage has a home port. Mine is Nigeria, where the problems are close enough to touch, starting with how people get around.',
  '#e0a526',
  10,
  6,
  now()
)
on conflict (id) do update set
  sort_order = excluded.sort_order,
  title = excluded.title,
  region_name = excluded.region_name,
  headline = excluded.headline,
  narration = excluded.narration,
  color = excluded.color,
  longitude = excluded.longitude,
  latitude = excluded.latitude,
  updated_at = now();

insert into public.stops (
  id, sort_order, title, region_name, headline, narration, color, longitude, latitude, updated_at
) values (
  'namerica',
  2,
  'Product work',
  'North America',
  'Product engineering',
  'Out here, ideas meet real users. Sign-ins, dashboards, orders, deployments: the quiet work that keeps a product afloat.',
  '#3f9e8f',
  -100,
  45,
  now()
)
on conflict (id) do update set
  sort_order = excluded.sort_order,
  title = excluded.title,
  region_name = excluded.region_name,
  headline = excluded.headline,
  narration = excluded.narration,
  color = excluded.color,
  longitude = excluded.longitude,
  latitude = excluded.latitude,
  updated_at = now();

insert into public.stops (
  id, sort_order, title, region_name, headline, narration, color, longitude, latitude, updated_at
) values (
  'europe',
  3,
  'Writing',
  'Europe',
  'The writing desk',
  'Somewhere over this water I started keeping a log. The ship that sails through it took its cue from a novel.',
  '#8e7cc3',
  15,
  50,
  now()
)
on conflict (id) do update set
  sort_order = excluded.sort_order,
  title = excluded.title,
  region_name = excluded.region_name,
  headline = excluded.headline,
  narration = excluded.narration,
  color = excluded.color,
  longitude = excluded.longitude,
  latitude = excluded.latitude,
  updated_at = now();

insert into public.stops (
  id, sort_order, title, region_name, headline, narration, color, longitude, latitude, updated_at
) values (
  'asia',
  4,
  'Research and AI',
  'Asia',
  'Research and AI',
  'Before the web apps, there was language. How do machines read us? I am still following that question.',
  '#d9604c',
  95,
  35,
  now()
)
on conflict (id) do update set
  sort_order = excluded.sort_order,
  title = excluded.title,
  region_name = excluded.region_name,
  headline = excluded.headline,
  narration = excluded.narration,
  color = excluded.color,
  longitude = excluded.longitude,
  latitude = excluded.latitude,
  updated_at = now();

insert into public.stops (
  id, sort_order, title, region_name, headline, narration, color, longitude, latitude, updated_at
) values (
  'oceania',
  5,
  'Experience',
  'Oceania',
  'Experience',
  'Nobody is born a navigator. First the internships, then a seat on a crew.',
  '#3d8fc4',
  135,
  -26,
  now()
)
on conflict (id) do update set
  sort_order = excluded.sort_order,
  title = excluded.title,
  region_name = excluded.region_name,
  headline = excluded.headline,
  narration = excluded.narration,
  color = excluded.color,
  longitude = excluded.longitude,
  latitude = excluded.latitude,
  updated_at = now();

insert into public.stops (
  id, sort_order, title, region_name, headline, narration, color, longitude, latitude, updated_at
) values (
  'samerica',
  6,
  'Ideas lab',
  'South America',
  'The lab: ideas in progress',
  'These shores are not built yet. I have marked them on the chart anyway.',
  '#5f9e48',
  -60,
  -15,
  now()
)
on conflict (id) do update set
  sort_order = excluded.sort_order,
  title = excluded.title,
  region_name = excluded.region_name,
  headline = excluded.headline,
  narration = excluded.narration,
  color = excluded.color,
  longitude = excluded.longitude,
  latitude = excluded.latitude,
  updated_at = now();

insert into public.stops (
  id, sort_order, title, region_name, headline, narration, color, longitude, latitude, updated_at
) values (
  'antarctica',
  7,
  'Say hello',
  'Antarctica',
  'Say hello',
  'The far edge of the map. You made it. Now tell me where you are headed.',
  '#9fb8c6',
  20,
  -72,
  now()
)
on conflict (id) do update set
  sort_order = excluded.sort_order,
  title = excluded.title,
  region_name = excluded.region_name,
  headline = excluded.headline,
  narration = excluded.narration,
  color = excluded.color,
  longitude = excluded.longitude,
  latitude = excluded.latitude,
  updated_at = now();

-- Log entries (Stop 7 uses virtual profile views only)
insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'proj-convoy',
  'africa',
  'project',
  'convoy.md',
  'Convoy',
  'Multi-service on-demand platform',
  array['Ride-hailing as the first problem solved for Nigeria, designed as a multi-service on-demand platform with dedicated customer and provider mobile and web applications.', 'Built across a self-hosted Convex backend and a Go dispatch service backed by Redis, spanning both backend architecture and frontend product engineering.']::text[],
  '[{"label":"Stack","value":"Convex + Go"},{"label":"Dispatch","value":"Redis"}]'::jsonb,
  array['Convex', 'Go', 'Redis', 'Mobile & Web', 'Ride-hailing']::text[],
  '2026',
  'Multi-platform',
  null,
  null,
  'none',
  true,
  true,
  1,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'proj-tumssoles',
  'africa',
  'project',
  'tumssoles.md',
  'TumSoles',
  'Footwear storefront & Admin CMS',
  array['Mobile-first showroom and protected Supabase CMS for handcrafted leather footwear serving campus shoppers (Ages 16–25).', 'Features a Couple Set colour-matching builder, zero-login WhatsApp Bag checkout, and client-side WebP/JPEG image compression before upload to keep mobile pages fast.']::text[],
  '[{"label":"Audience","value":"Ages 16–25"},{"label":"Checkout","value":"WhatsApp Bag"}]'::jsonb,
  array['Next.js', 'Supabase', 'CMS', 'E-Commerce', 'WebP']::text[],
  '2026',
  'Vercel',
  'https://tumsoles.vercel.app',
  'https://github.com/chubbyini/tumsoles',
  'public',
  true,
  true,
  2,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'proj-sojourner-mark',
  'africa',
  'project',
  'sojourner-mark.md',
  '@sojournerbuilds/mark',
  'Zero-dependency nautical SVG/CSS waymark token & route veil',
  array['Zero-dependency nautical SVG and CSS waymark token paired with a data-aware Next.js App Router route veil — powering the Waymark Ship on this chart.', 'Ships with 0 runtime dependencies, under 4kB of CSS, and native prefers-reduced-motion support.']::text[],
  '[{"label":"Runtime Deps","value":"0"},{"label":"CSS Budget","value":"< 4kB"}]'::jsonb,
  array['npm', 'SVG', 'CSS', 'Next.js', 'Reduced Motion']::text[],
  '2026',
  'npm',
  'https://www.npmjs.com/package/@sojournerbuilds/mark',
  null,
  'none',
  true,
  true,
  3,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'proj-shopa',
  'africa',
  'project',
  'shopa.md',
  'Shopa',
  'WhatsApp Commerce Platform',
  array['Commerce infrastructure for Nigeria''s informal markets: phone-generated WhatsApp storefronts, dynamic QR codes, and real-time analytics designed for merchants who sell primarily through chat.', 'Built to remove database bloat and friction for small vendors who need an instant, shareable storefront right from a phone.']::text[],
  '[{"label":"Channel","value":"WhatsApp"},{"label":"Discovery","value":"Dynamic QR"}]'::jsonb,
  array['Next.js', 'WhatsApp', 'QR Codes', 'Analytics', 'Commerce']::text[],
  '2026',
  'Vercel',
  'https://shopa-gamma.vercel.app',
  null,
  'private',
  true,
  true,
  4,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'proj-hexspec',
  'namerica',
  'project',
  'hexspec.md',
  'HexSpec',
  'AI design-specification studio',
  array['Builder-agnostic design-specification studio powered by Groq (llama-3.3-70b-versatile) with a deterministic local fallback so teams always receive a structured spec even offline.', 'Includes 6 responsive sandboxed iframe templates driven by a 12-variable token contract, WCAG contrast guardrails (AAA, AA, and Fail), compressed ?s= lz-string share links, Resend email dispatch, and 43 Vitest tests.']::text[],
  '[{"label":"Templates","value":"6 sandboxed"},{"label":"Tests","value":"43 Vitest"}]'::jsonb,
  array['Next.js', 'Groq', 'WCAG', 'lz-string', 'Resend', 'Vitest']::text[],
  '2026',
  'Vercel',
  'https://hexspec-hzyq.vercel.app/',
  null,
  'private',
  true,
  true,
  1,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'proj-logistics-suite',
  'namerica',
  'project',
  'logistics-suite.md',
  'Production Logistics Suite',
  'Merchant B2B portal, fleet dispatch workspace & operations admin',
  array['Production web suite spanning a merchant B2B ordering portal, a fleet partner dispatch workspace, and an operations admin platform.', 'Engineered a dynamic row-and-column RBAC permission matrix, previous-to-ledger wallet audit trails, live WebSocket rider tracking, server-side search with paginated data grids, and a Mapbox Geocoding v5 to v6 migration achieving a 95% QA pass rate at go-live.']::text[],
  '[{"label":"QA Pass Rate","value":"95%"},{"label":"Realtime","value":"WebSocket tracking"}]'::jsonb,
  array['Next.js', 'TypeScript', 'RBAC', 'WebSockets', 'Mapbox']::text[],
  '2025 – 2026',
  'Production Web',
  null,
  null,
  'none',
  true,
  true,
  2,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'proj-nature-nurture',
  'namerica',
  'project',
  'nature-nurture.md',
  'Nature & Nurture',
  'Environmental NGO portal',
  array['High-contrast advocacy and community outreach site engineered for fast loading on constrained mobile networks.', 'Prioritized accessible typography, WCAG AA color contrast, and a lean page budget under 500kB.']::text[],
  '[{"label":"Accessibility","value":"WCAG AA"},{"label":"Page Weight","value":"< 500kB"}]'::jsonb,
  array['Frontend', 'Accessibility', 'WCAG AA', 'Performance']::text[],
  '2025',
  'Netlify',
  'https://naturennurture.netlify.app/',
  null,
  'private',
  false,
  true,
  3,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'proj-ikomchat',
  'namerica',
  'project',
  'ikomchat.md',
  'IkomChat',
  'Real-time messaging app',
  array['Multi-user Socket.io, Node.js, Express, and React chat platform supporting live rooms, instant presence indicators, and under 100ms message delivery latency.']::text[],
  '[{"label":"Latency","value":"< 100ms"}]'::jsonb,
  array['Socket.io', 'Node.js', 'Express', 'React', 'Realtime']::text[],
  '2025',
  'Render',
  'https://ikomrealtimechatapps.onrender.com',
  'https://github.com/chubbyini/ikomrealtimechatapps',
  'public',
  false,
  true,
  4,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'proj-crimson-uplink',
  'europe',
  'project',
  'crimson-uplink.md',
  'Crimson Uplink',
  'Developer content engine',
  array['Multi-user, bring-your-own-key developer content engine and NLP signal pipeline built for turning technical work into crisp, publishable dispatches.', 'Its name comes from The Mech Touch, and so does the Waymark Ship sailing across this chart.']::text[],
  '[{"label":"Model Access","value":"BYOK"},{"label":"Pipeline","value":"NLP signals"}]'::jsonb,
  array['Next.js', 'NLP', 'BYOK', 'Developer Tools']::text[],
  '2026',
  'Vercel',
  'https://crimsonuplink.vercel.app',
  'https://github.com/chubbyini/crimson-uplink',
  'public',
  true,
  true,
  1,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'essay-optimizing-without-rsc-hype',
  'europe',
  'essay',
  'optimizing-without-rsc-hype.md',
  'Optimizing Performance Without Falling for the RSC Hype',
  'Practical web performance engineering beyond framework buzzwords',
  array['Published on Dev.to, examining how to measure and remove real frontend bottlenecks before rewriting everything around React Server Components.']::text[],
  '[{"label":"Platform","value":"Dev.to"}]'::jsonb,
  array['Performance', 'React', 'Next.js', 'Frontend']::text[],
  'Sep 21, 2026',
  'Dev.to',
  'https://dev.to/osibajo_inioluwa_74301be0/optimizing-performance-without-falling-for-the-rsc-hype-46oo',
  null,
  'none',
  true,
  true,
  2,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'essay-permission-matrix-rbac',
  'europe',
  'essay',
  'permission-matrix-rbac.md',
  'The Permission Matrix: Rows, Columns, and the Cheat Code for Admin Roles',
  'Designing scalable role-based access control for operations platforms',
  array['Published on Medium, detailing a row-and-column RBAC model built to keep sprawling admin permissions understandable and safe to evolve.']::text[],
  '[{"label":"Platform","value":"Medium"}]'::jsonb,
  array['RBAC', 'Architecture', 'Admin Systems']::text[],
  'Aug 11, 2026',
  'Medium',
  'https://medium.com/@inioluwaosibajo/the-permission-matrix-rows-columns-and-the-cheat-code-for-admin-roles-16995bca32bb',
  null,
  'none',
  true,
  true,
  3,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'essay-zero-byte-design',
  'europe',
  'essay',
  'zero-byte-design.md',
  'Zero-Byte Design: How I Use Math to Generate Unique Storefronts Without a DB',
  'Deterministic layout and palette synthesis with zero stored theme rows',
  array['Published on Medium, walking through how deterministic math generates distinct merchant storefronts without persisting heavyweight theme records.']::text[],
  '[{"label":"Platform","value":"Medium"}]'::jsonb,
  array['Systems Design', 'Determinism', 'E-Commerce']::text[],
  'Mar 29, 2026',
  'Medium',
  'https://medium.com/@inioluwaosibajo/zero-byte-design-how-i-use-math-to-generate-unique-storefronts-without-a-db-47685cedce18',
  null,
  'none',
  true,
  true,
  4,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'essay-whatsapp-economy',
  'europe',
  'essay',
  'whatsapp-economy.md',
  'The WhatsApp Economy: Re-engineering E-commerce for Nigeria''s Informal Markets',
  'Product lessons from building commerce around existing chat behavior',
  array['Published on Medium, exploring why meeting small vendors inside WhatsApp outperforms forcing traditional multi-step checkout flows.']::text[],
  '[{"label":"Platform","value":"Medium"}]'::jsonb,
  array['Product', 'Nigeria', 'WhatsApp', 'Commerce']::text[],
  'Mar 21, 2026',
  'Medium',
  'https://medium.com/@inioluwaosibajo/the-whatsapp-economy-re-engineering-e-commerce-for-nigerias-informal-markets-70d2feb9c379',
  null,
  'none',
  true,
  true,
  5,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'essay-storedna-hashing',
  'europe',
  'essay',
  'storedna-hashing.md',
  'StoreDNA: Using Deterministic Hashing to Eliminate Database Bloat',
  'Compact identity hashing for repeatable storefront generation',
  array['Published on Medium, breaking down how deterministic hashing replaces redundant per-storefront configuration rows in relational databases.']::text[],
  '[{"label":"Platform","value":"Medium"}]'::jsonb,
  array['Hashing', 'Databases', 'Architecture']::text[],
  'Mar 21, 2026',
  'Medium',
  'https://medium.com/@inioluwaosibajo/storedna-using-deterministic-hashing-to-eliminate-database-bloat-53ec58b2d752',
  null,
  'none',
  true,
  true,
  6,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'essay-dual-map-providers',
  'europe',
  'essay',
  'dual-map-providers.md',
  'I Refused to Pick a Map Provider. Here''s the Architecture That Lets Me Use Both.',
  'Provider-agnostic geocoding and routing boundaries for logistics apps',
  array['Published on Medium, outlining an adapter architecture that keeps production logistics products decoupled from any single mapping vendor.']::text[],
  '[{"label":"Platform","value":"Medium"}]'::jsonb,
  array['Maps', 'Architecture', 'Logistics']::text[],
  'Mar 11, 2026',
  'Medium',
  'https://medium.com/@inioluwaosibajo/i-refused-to-pick-a-map-provider-heres-the-architecture-that-lets-me-use-both-0b966c2aa2cc',
  null,
  'none',
  true,
  true,
  7,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'essay-uplink-series',
  'europe',
  'essay',
  'uplink-series/',
  'Uplink Series',
  'Seven-part building-in-public series',
  array['Prose-only overview documenting how Crimson Uplink was designed and built across seven chapters — from signal ingestion to developer publishing workflows.', 'Individual installments can be added as standalone entries as they are published.']::text[],
  '[{"label":"Format","value":"7-part series"}]'::jsonb,
  array['Building in Public', 'Crimson Uplink', 'Series']::text[],
  '2026',
  'Logbook',
  null,
  null,
  'none',
  false,
  true,
  8,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'paper-nlp-pipeline',
  'asia',
  'paper',
  'nlp-paper.pdf',
  'Hybrid Zero-Shot NLP Pipeline for Text Summarization and Question Generation',
  'IJRIAS Vol. 10, Issue 7, pp. 342–354',
  array['Published in the International Journal of Research and Innovation in Applied Science (IJRIAS), Vol. 10, Issue 7, pp. 342–354, July 2025.', 'Dual-stage BERT (TextRank) + BART + T5 pipeline running on a single 12 GB GPU without fine-tuning, achieving 0.87 BERTScore F1 and 80% human-rated MCQ relevance.']::text[],
  '[{"label":"BERTScore F1","value":"0.87"},{"label":"MCQ Relevance","value":"80%"},{"label":"Hardware","value":"12 GB GPU"}]'::jsonb,
  array['NLP', 'BERT', 'BART', 'T5', 'Zero-Shot', 'Research']::text[],
  'July 2025',
  'RePEc / IJRIAS',
  'https://ideas.repec.org/a/bjf/journl/v10y2025i7p342-354.html',
  null,
  'none',
  true,
  true,
  1,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'essay-how-llms-code',
  'asia',
  'essay',
  'how-llms-code.md',
  'How LLMs Code',
  'LLM explainer series',
  array['Prose-only overview of a building-in-public series explaining how large language models operate in AI-assisted coding, starting from tokens and messages.', 'Written to bridge intuition from practical software engineering to the mechanics underneath modern coding assistants.']::text[],
  '[]'::jsonb,
  array['LLMs', 'Tokens', 'AI-Assisted Coding', 'Explainer']::text[],
  '2026',
  'Logbook',
  null,
  null,
  'none',
  false,
  true,
  2,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'exp-junior-swe-logistics',
  'oceania',
  'experience',
  'junior-swe-logistics.log',
  'Junior Software Engineer — Logistics Platform',
  'Full-time product & platform engineering',
  array['Building and maintaining production web surfaces across merchant B2B ordering, fleet dispatch operations, and internal admin tooling.', 'Owns frontend reliability, RBAC workflows, real-time tracking integrations, and release verification alongside backend teammates.']::text[],
  '[]'::jsonb,
  array['Next.js', 'TypeScript', 'RBAC', 'WebSockets']::text[],
  'Jun 2026 – Present',
  'Full-time',
  null,
  null,
  'none',
  false,
  true,
  1,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'exp-intern-swe-logistics',
  'oceania',
  'experience',
  'intern-swe-logistics.log',
  'Software Engineering Intern — Logistics Platform',
  'Production dispatch, wallets & mapping systems',
  array['Contributed directly to merchant portals, fleet partner dashboards, wallet ledger audit trails, and paginated server-side data grids.', 'Delivered the Mapbox Geocoding v5 to v6 migration achieving a 95% QA pass rate at go-live.']::text[],
  '[{"label":"QA Pass Rate","value":"95%"}]'::jsonb,
  array['React', 'Next.js', 'Mapbox', 'Data Grids']::text[],
  'Dec 2025 – Jun 2026',
  'Internship',
  null,
  null,
  'none',
  false,
  true,
  2,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'exp-intern-affiliate-commerce',
  'oceania',
  'experience',
  'intern-affiliate-commerce.log',
  'Software Developer Intern — Affiliate E-Commerce Platform',
  'Frontend features & merchant workflows',
  array['Shipped responsive storefront interfaces, dashboard views, and integration workflows for an affiliate e-commerce platform prior to joining the logistics engineering team.']::text[],
  '[]'::jsonb,
  array['JavaScript', 'React', 'E-Commerce']::text[],
  'Mar 2025 – Dec 2025',
  'Internship',
  null,
  null,
  'none',
  false,
  true,
  3,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'exp-contractor-seasonal-web',
  'oceania',
  'experience',
  'contractor-seasonal-web.log',
  'Web Designer & Frontend Contractor — Seasonal',
  'Client web builds & performance tuning',
  array['Delivered seasonal client websites with mobile-first layouts, clean component systems, and accessible front-end delivery between primary engineering engagements.']::text[],
  '[]'::jsonb,
  array['Web Design', 'Frontend', 'Accessibility', 'Seasonal']::text[],
  '2025 – 2026',
  'Seasonal',
  null,
  null,
  'none',
  false,
  true,
  4,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'exp-intern-web-designer',
  'oceania',
  'experience',
  'intern-web-designer.log',
  'Web Designer Intern',
  'Responsive layouts & interface foundations',
  array['Designed and implemented responsive web interfaces, strengthening visual hierarchy, typography, and cross-browser polish.']::text[],
  '[]'::jsonb,
  array['UI Design', 'HTML', 'CSS', 'Responsive']::text[],
  'Aug 2024 – Nov 2024',
  'Internship',
  null,
  null,
  'none',
  false,
  true,
  5,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'exp-intern-network-it',
  'oceania',
  'experience',
  'intern-network-it.log',
  'Network & IT Intern',
  'Infrastructure support & systems troubleshooting',
  array['Supported local network configuration, hardware maintenance, and day-to-day IT operations, building foundational systems literacy.']::text[],
  '[]'::jsonb,
  array['Networking', 'IT Operations', 'Troubleshooting']::text[],
  'Aug 2023 – Feb 2024',
  'Internship',
  null,
  null,
  'none',
  false,
  true,
  6,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'edu-bsc-computer-science',
  'oceania',
  'education',
  'bsc-computer-science.edu',
  'B.Sc. Computer Science',
  'Air Force Institute of Technology (AFIT), Kaduna',
  array['Completed Bachelor of Science in Computer Science at the Air Force Institute of Technology (AFIT), Kaduna, culminating in published zero-shot NLP research.']::text[],
  '[]'::jsonb,
  array['Computer Science', 'AFIT Kaduna', 'NLP Research']::text[],
  'Graduated Sep 2025',
  'AFIT, Kaduna',
  null,
  null,
  'none',
  false,
  true,
  7,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'edu-nysc-service',
  'oceania',
  'education',
  'nysc-service.edu',
  'National Youth Service Corps (NYSC)',
  'Secondary Educator, Economics & Business Studies',
  array['Serving in Nigeria''s National Youth Service Corps (NYSC) as a secondary school educator teaching Economics and Business Studies.']::text[],
  '[]'::jsonb,
  array['NYSC', 'Education', 'Economics', 'Business Studies']::text[],
  '2026',
  'National Service',
  null,
  null,
  'none',
  false,
  true,
  8,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'idea-football-manager',
  'samerica',
  'idea',
  'football-manager.idea',
  'Club management sim',
  'Football Manager-style simulation in Next.js',
  array['Solo concept for a browser-native football club management simulation built with Next.js — focusing on fast match-day loops, squad planning, and tactile stat tables.']::text[],
  '[]'::jsonb,
  array['Next.js', 'Simulation', 'Game UI', 'Idea']::text[],
  null,
  'Concept',
  null,
  null,
  'none',
  false,
  true,
  1,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'idea-notis-panel',
  'samerica',
  'idea',
  'notis-panel.idea',
  'One home for notifications',
  'Android mission control for every alert',
  array['Android app idea consolidating scattered notifications across messaging, work, and system apps into one calm, prioritized mission control.']::text[],
  '[]'::jsonb,
  array['Android', 'Productivity', 'Notifications', 'Idea']::text[],
  null,
  'Concept',
  null,
  null,
  'none',
  false,
  true,
  2,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.entries (
  id, stop_id, kind, file_name, title, subtitle, body_paragraphs, metrics, tags,
  period_label, platform, live_url, repo_url, repo_visibility,
  featured_in_manifest, published, sort_order, updated_at
) values (
  'idea-inventory',
  'samerica',
  'idea',
  'inventory.idea',
  'Reorder alerts for retailers',
  'Barcode scanning & supplier alerts for small shops',
  array['Lightweight tool concept giving small retailers phone-based barcode scanning, automatic low-stock alerts, and one-tap supplier reorder emails.']::text[],
  '[]'::jsonb,
  array['Retail', 'Barcode', 'Inventory', 'Idea']::text[],
  null,
  'Concept',
  null,
  null,
  'none',
  false,
  true,
  3,
  now()
)
on conflict (id) do update set
  stop_id = excluded.stop_id,
  kind = excluded.kind,
  file_name = excluded.file_name,
  title = excluded.title,
  subtitle = excluded.subtitle,
  body_paragraphs = excluded.body_paragraphs,
  metrics = excluded.metrics,
  tags = excluded.tags,
  period_label = excluded.period_label,
  platform = excluded.platform,
  live_url = excluded.live_url,
  repo_url = excluded.repo_url,
  repo_visibility = excluded.repo_visibility,
  featured_in_manifest = excluded.featured_in_manifest,
  published = excluded.published,
  sort_order = excluded.sort_order,
  updated_at = now();

commit;
