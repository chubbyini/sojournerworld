import Link from "next/link";
import { SojournerToken } from "@sojournerbuilds/mark/tokens";
import type { LogEntry, VoyageData } from "@/domain/types";
import { buildManifestProjection } from "@/domain/voyage";
import { toSafeHref, toSafeMailto } from "@/components/voyage/safe-href";
import { PrintButton } from "./print-button";

interface ManifestViewProps {
  data: VoyageData;
}

const GENERIC_GITHUB_ROOT = /^https?:\/\/(www\.)?github\.com\/chubbyini\/?$/i;

function getSafeRepoHref(entry: LogEntry): string | null {
  if (entry.repo_visibility !== "public") return null;
  const href = toSafeHref(entry.repo_url);
  if (!href || GENERIC_GITHUB_ROOT.test(href)) return null;
  return href;
}

function SectionHeading({ id, children }: { id: string; children: string }) {
  return (
    <h2
      id={id}
      className="border-b border-[var(--line)] pb-2 font-[family-name:var(--font-display)] text-2xl tracking-tight text-[var(--ink)]"
    >
      {children}
    </h2>
  );
}

function MetricList({ metrics }: { metrics: LogEntry["metrics"] }) {
  if (metrics.length === 0) return null;
  return (
    <dl className="mt-3 flex flex-wrap gap-2">
      {metrics.map((metric) => (
        <div
          key={`${metric.label}-${metric.value}`}
          className="inline-flex items-baseline gap-1.5 rounded border border-[var(--line)] bg-[var(--bg)]/60 px-2.5 py-1 text-xs print:bg-transparent"
        >
          <dt className="text-[var(--mut)]">{metric.label}</dt>
          <dd className="font-semibold text-[var(--ink)]">{metric.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function TagRow({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Technologies and topics">
      {tags.map((tag) => (
        <li
          key={tag}
          className="rounded border border-[var(--line)] px-2 py-0.5 text-[11px] font-medium text-[var(--mut)]"
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}

export function ManifestView({ data }: ManifestViewProps) {
  const manifest = buildManifestProjection(data);
  const { profile, experience, education, featuredProjects, essays, papers, counts } =
    manifest;

  const safeEmailHref = toSafeMailto(profile.socials.email);
  const socialLinks = [
    { label: "GitHub", href: toSafeHref(profile.socials.github) },
    { label: "LinkedIn", href: toSafeHref(profile.socials.linkedin) },
    { label: "Medium", href: toSafeHref(profile.socials.medium) },
    { label: "Dev.to", href: toSafeHref(profile.socials.devto) },
  ].filter((item): item is { label: string; href: string } => item.href !== null);

  const plural = (count: number, singular: string, pluralLabel: string) =>
    count === 1 ? singular : pluralLabel;

  const highlights = [
    {
      label: plural(counts.stops, "Voyage stop", "Voyage stops"),
      value: counts.stops,
      testId: "count-stops",
    },
    {
      label: plural(counts.experienceRoles, "Experience role", "Experience roles"),
      value: counts.experienceRoles,
      testId: "count-experience",
    },
    {
      label: plural(counts.featuredProjects, "Featured build", "Featured builds"),
      value: counts.featuredProjects,
      testId: "count-projects",
    },
    {
      label: plural(counts.essays, "Essay & series", "Essays & series"),
      value: counts.essays,
      testId: "count-essays",
    },
    {
      label: plural(counts.papers, "Research paper", "Research papers"),
      value: counts.papers,
      testId: "count-papers",
    },
  ];

  return (
    <div className="safe-area-pad min-h-screen bg-[var(--bg)] text-[var(--ink)] print:bg-white">
      <div className="mx-auto max-w-4xl px-5 py-6 sm:px-8 sm:py-10 print:max-w-none print:px-0 print:py-0">
        {/* Top toolbar — hidden when printing */}
        <nav
          aria-label="Manifest actions"
          className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--line)] bg-[var(--pan)]/90 px-4 py-3 print:hidden"
        >
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hover-brass inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]"
            >
              ← Return to the chart
            </Link>
            <div className="hidden items-center gap-2 border-l border-[var(--line)] pl-3 sm:flex">
              <SojournerToken
                variant="waymark"
                size={24}
                spinning={false}
                glow={false}
                title="Sojourner Builds waymark"
              />
              <span className="font-[family-name:var(--font-display)] text-sm text-[var(--ink)]">
                Ship&apos;s Manifest
              </span>
            </div>
          </div>
          <PrintButton />
        </nav>

        <main className="rounded-xl border border-[var(--line)] bg-[var(--pan)] px-6 py-8 shadow-sm sm:px-10 sm:py-12 print:rounded-none print:border-0 print:bg-white print:px-0 print:py-0 print:shadow-none">
          {/* Header */}
          <header className="border-b border-[var(--line)] pb-6">
            <p className="text-xs font-semibold text-[var(--brass)]">
              Ship&apos;s Manifest
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl leading-tight tracking-tight text-[var(--ink)] sm:text-4xl">
              {profile.full_name}
            </h1>
            <p className="mt-1.5 text-lg font-medium text-[var(--ink)]">
              {profile.role_title}
            </p>
            <p className="mt-1.5 max-w-[72ch] text-sm text-[var(--mut)]">
              {profile.location} · {profile.availability}
            </p>

            {(safeEmailHref || socialLinks.length > 0) ? (
              <ul
                className="mt-4 flex flex-wrap gap-2 text-xs"
                aria-label="Verified channels"
              >
                {safeEmailHref ? (
                  <li>
                    <a
                      href={safeEmailHref}
                      className="hover-brass inline-flex items-center rounded-md border border-[var(--line)] bg-[var(--bg)]/60 px-2.5 py-1 font-semibold text-[var(--brass)] print:border-[var(--line)] print:bg-transparent"
                    >
                      Email
                    </a>
                  </li>
                ) : null}
                {socialLinks.map((social) => (
                  <li key={social.label}>
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover-brass inline-flex items-center rounded-md border border-[var(--line)] bg-[var(--bg)]/60 px-2.5 py-1 font-semibold text-[var(--ink)] print:border-[var(--line)] print:bg-transparent"
                    >
                      {social.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </header>

          {/* Dynamic Highlights Strip */}
          <section
            aria-labelledby="manifest-highlights"
            className="mt-6 rounded-lg border border-[var(--line)] bg-[var(--bg)]/50 p-4 print:bg-transparent"
          >
            <h2 id="manifest-highlights" className="sr-only">
              At a glance
            </h2>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              {highlights.map((item) => (
                <div key={item.testId}>
                  <dd
                    data-testid={item.testId}
                    className="font-[family-name:var(--font-display)] text-2xl leading-none text-[var(--brass)]"
                  >
                    {item.value}
                  </dd>
                  <dt className="mt-1 text-xs font-medium text-[var(--mut)]">
                    {item.label}
                  </dt>
                </div>
              ))}
            </dl>
          </section>

          <div className="mt-9 space-y-10 print:mt-7 print:space-y-8">
            {/* Summary */}
            <section aria-labelledby="manifest-summary">
              <SectionHeading id="manifest-summary">Summary</SectionHeading>
              <div className="mt-4 space-y-3">
                {profile.bio_paragraphs.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="max-w-[72ch] text-[15px] leading-relaxed text-[var(--ink)]"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>

            {/* Experience */}
            <section aria-labelledby="manifest-experience">
              <SectionHeading id="manifest-experience">Experience</SectionHeading>
              <div className="mt-5 space-y-6">
                {experience.map((role) => (
                  <article
                    key={role.id}
                    className="border-b border-[var(--line)]/60 pb-5 last:border-b-0 last:pb-0 print:break-inside-avoid"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-base font-semibold leading-snug text-[var(--ink)]">
                        {role.title}
                      </h3>
                      {role.period_label ? (
                        <span className="shrink-0 font-mono text-xs text-[var(--mut)]">
                          {role.period_label}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--mut)]">
                      <span>{role.subtitle}</span>
                      {role.platform ? (
                        <span className="rounded border border-[var(--line)] px-1.5 py-0.5 text-[11px] font-medium">
                          {role.platform}
                        </span>
                      ) : null}
                    </div>
                    {role.body_paragraphs.length > 0 ? (
                      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--ink)] marker:text-[var(--brass)]">
                        {role.body_paragraphs.map((line, idx) => (
                          <li key={idx} className="max-w-[70ch]">
                            {line}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <MetricList metrics={role.metrics} />
                    <TagRow tags={role.tags} />
                  </article>
                ))}
              </div>
            </section>

            {/* Curated Featured Builds */}
            <section aria-labelledby="manifest-builds">
              <SectionHeading id="manifest-builds">
                Featured Builds
              </SectionHeading>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 print:grid-cols-1 print:gap-4">
                {featuredProjects.map((project) => {
                  const safeLiveHref = toSafeHref(project.live_url);
                  const safeRepoHref = getSafeRepoHref(project);

                  return (
                    <article
                      key={project.id}
                      className="flex flex-col rounded-lg border border-[var(--line)] bg-[var(--bg)]/40 p-4 print:break-inside-avoid print:bg-transparent"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-base font-semibold leading-snug text-[var(--ink)]">
                          {project.title}
                        </h3>
                        {project.period_label ? (
                          <span className="font-mono text-[11px] text-[var(--mut)]">
                            {project.period_label}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-[var(--brass)]">
                        {project.subtitle}
                      </p>

                      <div className="mt-2.5 flex-1 space-y-2">
                        {project.body_paragraphs.map((paragraph, idx) => (
                          <p
                            key={idx}
                            className="max-w-[70ch] text-sm leading-relaxed text-[var(--ink)]"
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>

                      <MetricList metrics={project.metrics} />
                      <TagRow tags={project.tags} />

                      {(safeLiveHref ||
                        safeRepoHref ||
                        project.repo_visibility === "private") ? (
                        <div className="mt-4 flex flex-wrap items-center gap-2 pt-1 text-xs">
                          {safeLiveHref ? (
                            <a
                              href={safeLiveHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover-brass inline-flex items-center rounded border border-[var(--line)] bg-[var(--pan)] px-2.5 py-1 font-semibold text-[var(--ink)]"
                            >
                              Live ↗
                            </a>
                          ) : null}
                          {safeRepoHref ? (
                            <a
                              href={safeRepoHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover-brass inline-flex items-center rounded border border-[var(--line)] bg-[var(--pan)] px-2.5 py-1 font-semibold text-[var(--ink)]"
                            >
                              Public repo ↗
                            </a>
                          ) : project.repo_visibility === "private" ? (
                            <span className="inline-flex items-center rounded border border-[var(--line)] px-2.5 py-1 font-semibold text-[var(--mut)]">
                              Private repo
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Published Writing */}
            <section aria-labelledby="manifest-writing">
              <SectionHeading id="manifest-writing">
                Published Writing
              </SectionHeading>
              <div className="mt-5 space-y-4">
                {essays.map((essay) => {
                  const safeLiveHref = toSafeHref(essay.live_url);

                  return (
                    <article
                      key={essay.id}
                      className="rounded-lg border border-[var(--line)] bg-[var(--bg)]/35 p-4 print:break-inside-avoid print:bg-transparent"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-base font-semibold leading-snug text-[var(--ink)]">
                          {essay.title}
                        </h3>
                        <div className="flex shrink-0 items-center gap-2 text-xs text-[var(--mut)]">
                          {essay.platform ? (
                            <span className="rounded border border-[var(--line)] px-1.5 py-0.5 text-[11px] font-medium">
                              {essay.platform}
                            </span>
                          ) : null}
                          {essay.period_label ? (
                            <span className="font-mono text-[11px]">
                              {essay.period_label}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <p className="mt-1 max-w-[70ch] text-xs font-medium text-[var(--mut)]">
                        {essay.subtitle}
                      </p>
                      {essay.body_paragraphs.length > 0 ? (
                        <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-[var(--ink)]">
                          {essay.body_paragraphs[0]}
                        </p>
                      ) : null}
                      {safeLiveHref ? (
                        <div className="mt-3">
                          <a
                            href={safeLiveHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover-brass inline-flex items-center rounded border border-[var(--line)] bg-[var(--pan)] px-2.5 py-1 text-xs font-semibold text-[var(--brass)]"
                          >
                            Read on {essay.platform ?? "source"} ↗
                          </a>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Research Papers */}
            <section aria-labelledby="manifest-research">
              <SectionHeading id="manifest-research">
                Research Papers
              </SectionHeading>
              <div className="mt-5 space-y-4">
                {papers.map((paper) => {
                  const safeLiveHref = toSafeHref(paper.live_url);

                  return (
                    <article
                      key={paper.id}
                      className="rounded-lg border border-[var(--line)] bg-[var(--bg)]/40 p-4 print:break-inside-avoid print:bg-transparent"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-base font-semibold leading-snug text-[var(--ink)]">
                          {paper.title}
                        </h3>
                        {paper.period_label ? (
                          <span className="shrink-0 font-mono text-xs text-[var(--mut)]">
                            {paper.period_label}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs font-medium text-[var(--brass)]">
                        {paper.subtitle}
                      </p>
                      <div className="mt-2.5 space-y-2">
                        {paper.body_paragraphs.map((paragraph, idx) => (
                          <p
                            key={idx}
                            className="max-w-[70ch] text-sm leading-relaxed text-[var(--ink)]"
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                      <MetricList metrics={paper.metrics} />
                      <TagRow tags={paper.tags} />
                      {safeLiveHref ? (
                        <div className="mt-3">
                          <a
                            href={safeLiveHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover-brass inline-flex items-center rounded border border-[var(--line)] bg-[var(--pan)] px-2.5 py-1 text-xs font-semibold text-[var(--brass)]"
                          >
                            Read paper on {paper.platform ?? "RePEc"} ↗
                          </a>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Education */}
            <section aria-labelledby="manifest-education">
              <SectionHeading id="manifest-education">Education</SectionHeading>
              <div className="mt-5 space-y-4">
                {education.map((edu) => (
                  <article
                    key={edu.id}
                    className="border-b border-[var(--line)]/60 pb-4 last:border-b-0 last:pb-0 print:break-inside-avoid"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-base font-semibold leading-snug text-[var(--ink)]">
                        {edu.title}
                      </h3>
                      {edu.period_label ? (
                        <span className="shrink-0 font-mono text-xs text-[var(--mut)]">
                          {edu.period_label}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-sm text-[var(--mut)]">
                      {edu.subtitle}
                    </p>
                    {edu.body_paragraphs.length > 0 ? (
                      <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-[var(--ink)]">
                        {edu.body_paragraphs.join(" ")}
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>

            {/* Technical Skills */}
            <section aria-labelledby="manifest-skills">
              <SectionHeading id="manifest-skills">
                Technical Skills
              </SectionHeading>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 print:break-inside-avoid">
                {profile.skills.map((group) => (
                  <div
                    key={group.group}
                    className="rounded-lg border border-[var(--line)] bg-[var(--bg)]/35 p-4 print:bg-transparent"
                  >
                    <h3 className="text-xs font-semibold text-[var(--brass)]">
                      {group.group}
                    </h3>
                    <ul className="mt-2.5 flex flex-wrap gap-1.5">
                      {group.items.map((item) => (
                        <li
                          key={item}
                          className="rounded border border-[var(--line)] bg-[var(--pan)] px-2 py-0.5 text-xs text-[var(--ink)] print:bg-transparent"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Footer */}
          <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-5 text-xs text-[var(--mut)]">
            <p>
              Sojourner — The Sojourner&apos;s Log · {profile.full_name}
            </p>
            <Link
              href="/"
              className="hover-brass inline-flex items-center rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 font-semibold text-[var(--ink)] print:hidden"
            >
              ← Return to the chart
            </Link>
          </footer>
        </main>
      </div>
    </div>
  );
}
