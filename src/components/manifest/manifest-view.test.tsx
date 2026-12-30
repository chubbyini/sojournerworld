import React from "react";
import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { buildManifestProjection } from "@/domain/voyage";
import { SEED_VOYAGE_DATA } from "@/lib/repository/seed-data";
import { ManifestView } from "./manifest-view";
import { PrintButton } from "./print-button";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("PrintButton", () => {
  it("calls window.print() when clicked", async () => {
    const user = userEvent.setup();
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});

    render(<PrintButton />);

    await user.click(screen.getByRole("button", { name: /print|save pdf/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);
  });
});

describe("ManifestView", () => {
  it("renders dynamic counts strictly from buildManifestProjection(data)", () => {
    const projection = buildManifestProjection(SEED_VOYAGE_DATA);
    const { unmount } = render(<ManifestView data={SEED_VOYAGE_DATA} />);

    const highlights = screen.getByRole("region", { name: /at a glance/i });
    expect(within(highlights).getByTestId("count-stops").textContent).toBe(
      String(projection.counts.stops),
    );
    expect(within(highlights).getByTestId("count-experience").textContent).toBe(
      String(projection.counts.experienceRoles),
    );
    expect(within(highlights).getByTestId("count-projects").textContent).toBe(
      String(projection.counts.featuredProjects),
    );
    expect(within(highlights).getByTestId("count-essays").textContent).toBe(
      String(projection.counts.essays),
    );
    expect(within(highlights).getByTestId("count-papers").textContent).toBe(
      String(projection.counts.papers),
    );

    unmount();

    // Mutated subset proves counts are never hardcoded
    const subsetData = {
      ...SEED_VOYAGE_DATA,
      stops: SEED_VOYAGE_DATA.stops.slice(0, 3),
      entries: SEED_VOYAGE_DATA.entries.filter(
        (e) => e.id === "exp-junior-swe-logistics" || e.id === "proj-tumssoles",
      ),
    };
    const subsetProjection = buildManifestProjection(subsetData);
    const { unmount: unmountSubset } = render(<ManifestView data={subsetData} />);

    const updatedHighlights = screen.getByRole("region", { name: /at a glance/i });
    expect(
      within(updatedHighlights).getByTestId("count-stops").textContent,
    ).toBe(String(subsetProjection.counts.stops));
    expect(
      within(updatedHighlights).getByTestId("count-experience").textContent,
    ).toBe(String(subsetProjection.counts.experienceRoles));
    expect(
      within(updatedHighlights).getByTestId("count-projects").textContent,
    ).toBe(String(subsetProjection.counts.featuredProjects));
    expect(
      within(updatedHighlights).getByTestId("count-essays").textContent,
    ).toBe(String(subsetProjection.counts.essays));
    expect(
      within(updatedHighlights).getByTestId("count-papers").textContent,
    ).toBe(String(subsetProjection.counts.papers));

    // Singular vs plural labels on highlight counts
    expect(within(updatedHighlights).getByText(/^Experience role$/)).toBeInTheDocument();
    expect(within(updatedHighlights).getByText(/^Featured build$/)).toBeInTheDocument();
    expect(within(updatedHighlights).getByText(/^Voyage stops$/)).toBeInTheDocument();
    expect(within(updatedHighlights).getByText(/^Essays & series$/)).toBeInTheDocument();
    expect(within(updatedHighlights).getByText(/^Research papers$/)).toBeInTheDocument();

    unmountSubset();

    const singleEachData = {
      ...SEED_VOYAGE_DATA,
      stops: SEED_VOYAGE_DATA.stops.slice(0, 1),
      entries: [
        SEED_VOYAGE_DATA.entries.find((e) => e.kind === "experience")!,
        SEED_VOYAGE_DATA.entries.find((e) => e.kind === "project" && e.featured_in_manifest)!,
        SEED_VOYAGE_DATA.entries.find((e) => e.kind === "essay")!,
        SEED_VOYAGE_DATA.entries.find((e) => e.kind === "paper")!,
      ],
    };
    render(<ManifestView data={singleEachData} />);
    const singleHighlights = screen.getByRole("region", { name: /at a glance/i });
    expect(within(singleHighlights).getByText(/^Voyage stop$/)).toBeInTheDocument();
    expect(within(singleHighlights).getByText(/^Experience role$/)).toBeInTheDocument();
    expect(within(singleHighlights).getByText(/^Featured build$/)).toBeInTheDocument();
    expect(within(singleHighlights).getByText(/^Essay & series$/)).toBeInTheDocument();
    expect(within(singleHighlights).getByText(/^Research paper$/)).toBeInTheDocument();
  });

  it("renders header identity, verified socials, return links to /, and print:hidden toolbar", () => {
    render(<ManifestView data={SEED_VOYAGE_DATA} />);

    const header = screen.getByRole("banner");
    expect(
      within(header).getByRole("heading", { level: 1, name: SEED_VOYAGE_DATA.profile.full_name }),
    ).toBeInTheDocument();
    expect(within(header).getByText(SEED_VOYAGE_DATA.profile.role_title)).toBeInTheDocument();
    expect(within(header).getByText(new RegExp(SEED_VOYAGE_DATA.profile.location, "i"))).toBeInTheDocument();

    const toolbar = screen.getByRole("navigation", { name: /manifest actions/i });
    expect(toolbar.className).toContain("print:hidden");
    expect(
      within(toolbar).getByRole("link", { name: /return to the chart/i }),
    ).toHaveAttribute("href", "/");
    expect(
      within(toolbar).getByRole("button", { name: /print|save pdf/i }),
    ).toBeInTheDocument();

    // Upright Waymark token in toolbar
    expect(toolbar.querySelector("svg.sj-token")).not.toBeNull();

    // Footer return link
    const footer = screen.getByRole("contentinfo");
    expect(
      within(footer).getByRole("link", { name: /return to the chart/i }),
    ).toHaveAttribute("href", "/");

    // Verified social links
    expect(screen.getByRole("link", { name: /email/i })).toHaveAttribute(
      "href",
      `mailto:${SEED_VOYAGE_DATA.profile.socials.email}`,
    );
    expect(screen.getByRole("link", { name: /^github$/i })).toHaveAttribute(
      "href",
      SEED_VOYAGE_DATA.profile.socials.github,
    );
    expect(screen.getByRole("link", { name: /^linkedin$/i })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/inioluwa-osibajo-b02231235/",
    );
    expect(screen.getByRole("link", { name: /^medium$/i })).toHaveAttribute(
      "href",
      SEED_VOYAGE_DATA.profile.socials.medium,
    );
    expect(screen.getByRole("link", { name: /^dev\.to$/i })).toHaveAttribute(
      "href",
      SEED_VOYAGE_DATA.profile.socials.devto,
    );
  });

  it("renders 6 experience roles with semantic list-disc items and 2 education rows with zero grades", () => {
    render(<ManifestView data={SEED_VOYAGE_DATA} />);

    const expSection = screen.getByRole("region", { name: /^experience$/i });
    const expItems = within(expSection).getAllByRole("article");
    expect(expItems).toHaveLength(6);

    const listItems = expSection.querySelectorAll("li");
    expect(listItems.length).toBeGreaterThan(0);
    for (const li of listItems) {
      expect(li.textContent ?? "").not.toContain("•");
    }
    const achievementLists = expSection.querySelectorAll(
      'ul:not([aria-label="Technologies and topics"])',
    );
    expect(achievementLists).toHaveLength(6);
    for (const ul of achievementLists) {
      expect(ul.className).toContain("list-disc");
    }

    const eduSection = screen.getByRole("region", { name: /^education$/i });
    const eduItems = within(eduSection).getAllByRole("article");
    expect(eduItems).toHaveLength(2);
    const eduText = eduSection.textContent ?? "";
    expect(eduText).not.toMatch(/second class|2:1|\bgpa\b|\bcgpa\b|honours|honors/i);
  });

  it("renders curated featured builds with exact live, public repo, and private repo truth", () => {
    const projection = buildManifestProjection(SEED_VOYAGE_DATA);
    render(<ManifestView data={SEED_VOYAGE_DATA} />);

    const buildsSection = screen.getByRole("region", { name: /featured builds/i });
    const buildCards = within(buildsSection).getAllByRole("article");
    expect(buildCards).toHaveLength(projection.featuredProjects.length);

    // No anchor may point at the generic github.com/chubbyini profile root as a repo link
    const repoLinks = Array.from(buildsSection.querySelectorAll("a[href]"));
    for (const link of repoLinks) {
      expect(link.getAttribute("href")).not.toMatch(
        /^https?:\/\/(www\.)?github\.com\/chubbyini\/?$/i,
      );
    }

    // TumSoles: live + public repo
    const tumSolesCard = buildCards.find((card) =>
      card.textContent?.includes("TumSoles"),
    );
    expect(tumSolesCard).toBeDefined();
    expect(
      within(tumSolesCard!).getByRole("link", { name: /live/i }),
    ).toHaveAttribute("href", "https://tumsoles.vercel.app");
    expect(
      within(tumSolesCard!).getByRole("link", { name: /public repo/i }),
    ).toHaveAttribute("href", "https://github.com/chubbyini/tumsoles");

    // Shopa: live + Private repo label
    const shopaCard = buildCards.find((card) =>
      card.textContent?.includes("Shopa"),
    );
    expect(shopaCard).toBeDefined();
    expect(
      within(shopaCard!).getByRole("link", { name: /live/i }),
    ).toHaveAttribute("href", "https://shopa-gamma.vercel.app");
    expect(within(shopaCard!).getByText(/private repo/i)).toBeInTheDocument();
    expect(
      within(shopaCard!).queryByRole("link", { name: /repo/i }),
    ).not.toBeInTheDocument();

    // HexSpec: live + Private repo label
    const hexSpecCard = buildCards.find((card) =>
      card.textContent?.includes("HexSpec"),
    );
    expect(hexSpecCard).toBeDefined();
    expect(within(hexSpecCard!).getByText(/private repo/i)).toBeInTheDocument();
  });

  it("renders all 6 external essays with full canonical hex-hash URLs and omits empty links on prose-only entries", () => {
    render(<ManifestView data={SEED_VOYAGE_DATA} />);

    const writingSection = screen.getByRole("region", { name: /published writing/i });
    const links = Array.from(writingSection.querySelectorAll("a[href]"));
    const hrefs = links.map((a) => a.getAttribute("href"));

    const expectedUrls = [
      "https://dev.to/osibajo_inioluwa_74301be0/optimizing-performance-without-falling-for-the-rsc-hype-46oo",
      "https://medium.com/@inioluwaosibajo/the-permission-matrix-rows-columns-and-the-cheat-code-for-admin-roles-16995bca32bb",
      "https://medium.com/@inioluwaosibajo/zero-byte-design-how-i-use-math-to-generate-unique-storefronts-without-a-db-47685cedce18",
      "https://medium.com/@inioluwaosibajo/the-whatsapp-economy-re-engineering-e-commerce-for-nigerias-informal-markets-70d2feb9c379",
      "https://medium.com/@inioluwaosibajo/storedna-using-deterministic-hashing-to-eliminate-database-bloat-53ec58b2d752",
      "https://medium.com/@inioluwaosibajo/i-refused-to-pick-a-map-provider-heres-the-architecture-that-lets-me-use-both-0b966c2aa2cc",
    ];

    expect(hrefs).toHaveLength(6);
    for (const url of expectedUrls) {
      expect(hrefs).toContain(url);
    }

    // Prose-only overview entries still appear without empty links
    const uplinkArticle = within(writingSection)
      .getAllByRole("article")
      .find((card) => card.textContent?.includes("Uplink Series"));
    expect(uplinkArticle).toBeDefined();
    expect(uplinkArticle!.querySelectorAll("a")).toHaveLength(0);

    const howLlmsArticle = within(writingSection)
      .getAllByRole("article")
      .find((card) => card.textContent?.includes("How LLMs Code"));
    expect(howLlmsArticle).toBeDefined();
    expect(howLlmsArticle!.querySelectorAll("a")).toHaveLength(0);
  });

  it("renders IJRIAS July 2025 paper with 0.87 BERTScore F1 and RePEc link", () => {
    render(<ManifestView data={SEED_VOYAGE_DATA} />);

    const researchSection = screen.getByRole("region", { name: /research papers/i });
    const text = researchSection.textContent ?? "";
    expect(text).toContain("IJRIAS");
    expect(text).toContain("July 2025");
    expect(text).toContain("0.87");
    expect(text).toContain("BERTScore F1");
    expect(text).toContain("0.87 BERTScore F1");

    expect(
      within(researchSection).getByRole("link", { name: /repec|read paper/i }),
    ).toHaveAttribute(
      "href",
      "https://ideas.repec.org/a/bjf/journl/v10y2025i7p342-354.html",
    );
  });

  it("renders technical skills and enforces zero literal bullets and strict anonymization", () => {
    const { container } = render(<ManifestView data={SEED_VOYAGE_DATA} />);

    const skillsSection = screen.getByRole("region", { name: /technical skills/i });
    for (const group of SEED_VOYAGE_DATA.profile.skills) {
      expect(within(skillsSection).getByText(group.group)).toBeInTheDocument();
    }

    const fullText = container.textContent ?? "";
    expect(fullText).not.toMatch(/picckr/i);
    expect(fullText).not.toMatch(/vissionnaire/i);
    expect(fullText).not.toMatch(/\bjoel\b/i);

    for (const li of container.querySelectorAll("li")) {
      expect(li.textContent ?? "").not.toContain("•");
    }
    expect(fullText).not.toContain("•");
  });

  it("filters unsafe javascript: URLs via toSafeHref and toSafeMailto", () => {
    const unsafeData = {
      ...SEED_VOYAGE_DATA,
      profile: {
        ...SEED_VOYAGE_DATA.profile,
        socials: {
          ...SEED_VOYAGE_DATA.profile.socials,
          email: "bad email with spaces",
          github: "javascript:alert(1)",
        },
      },
      entries: SEED_VOYAGE_DATA.entries.map((entry) =>
        entry.id === "proj-tumssoles"
          ? {
              ...entry,
              live_url: "javascript:alert(2)",
              repo_url: "javascript:alert(3)",
            }
          : entry,
      ),
    };

    const { container } = render(<ManifestView data={unsafeData} />);
    const anchors = Array.from(container.querySelectorAll("a[href]"));
    expect(
      anchors.some((a) =>
        (a.getAttribute("href") ?? "").toLowerCase().startsWith("javascript:"),
      ),
    ).toBe(false);
    expect(screen.queryByRole("link", { name: /^github$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^email$/i })).not.toBeInTheDocument();
  });
});
