import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  within,
  act,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SEED_VOYAGE_DATA } from "@/lib/repository/seed-data";
import { getEntriesForStop } from "@/domain/voyage";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import { SEEN_STORAGE_KEY, loadSeenIds, saveSeenIds } from "./stamp-storage";
import { toSafeHref, toSafeMailto } from "./safe-href";
import { StopBar } from "./stop-bar";
import { VoyageShell } from "./voyage-shell";

function createMockCanvasContext(): CanvasRenderingContext2D {
  const noop = () => {};
  return {
    save: noop,
    restore: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    closePath: noop,
    fill: noop,
    stroke: noop,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    drawImage: noop,
    setTransform: noop,
    setLineDash: noop,
    strokeText: noop,
    fillText: noop,
    measureText: () => ({ width: 40 }) as TextMetrics,
    globalAlpha: 1,
    fillStyle: "#000000",
    strokeStyle: "#000000",
    lineWidth: 1,
    lineDashOffset: 0,
    font: "",
    textAlign: "left",
    textBaseline: "alphabetic",
  } as unknown as CanvasRenderingContext2D;
}

class MockResizeObserver {
  private readonly callback: ResizeObserverCallback;
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }
  observe(target: Element) {
    this.callback(
      [
        {
          target,
          contentRect: {
            width: 1200,
            height: 720,
            top: 0,
            left: 0,
            right: 1200,
            bottom: 720,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          },
        } as ResizeObserverEntry,
      ],
      this as unknown as ResizeObserver,
    );
  }
  unobserve() {}
  disconnect() {}
}

let prefersReducedMotion = false;
let prefersDarkScheme = false;
let originalGetContext: typeof HTMLCanvasElement.prototype.getContext;
let originalResizeObserver: typeof globalThis.ResizeObserver | undefined;
let originalMatchMedia: typeof window.matchMedia | undefined;
let originalRaf: typeof window.requestAnimationFrame;
let originalCaf: typeof window.cancelAnimationFrame;

beforeEach(() => {
  prefersReducedMotion = false;
  prefersDarkScheme = false;
  window.localStorage.clear();
  window.location.hash = "";
  document.documentElement.removeAttribute("data-theme");

  originalGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = vi.fn(() =>
    createMockCanvasContext(),
  ) as unknown as typeof HTMLCanvasElement.prototype.getContext;

  originalResizeObserver = globalThis.ResizeObserver;
  globalThis.ResizeObserver =
    MockResizeObserver as unknown as typeof ResizeObserver;

  originalMatchMedia = window.matchMedia;
  window.matchMedia = vi.fn((query: string) => ({
    matches: query.includes("prefers-reduced-motion")
      ? prefersReducedMotion
      : query.includes("prefers-color-scheme: dark")
        ? prefersDarkScheme
        : false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;

  originalRaf = window.requestAnimationFrame;
  originalCaf = window.cancelAnimationFrame;
  let rafId = 0;
  window.requestAnimationFrame = vi.fn(() => ++rafId);
  window.cancelAnimationFrame = vi.fn();
});

afterEach(() => {
  HTMLCanvasElement.prototype.getContext = originalGetContext;
  if (originalResizeObserver) {
    globalThis.ResizeObserver = originalResizeObserver;
  }
  if (originalMatchMedia) {
    window.matchMedia = originalMatchMedia;
  }
  window.requestAnimationFrame = originalRaf;
  window.cancelAnimationFrame = originalCaf;
  vi.restoreAllMocks();
});

describe("safe-href", () => {
  it("allows only https:, http:, and mailto: URLs", () => {
    expect(toSafeHref("https://example.com")).toBe("https://example.com");
    expect(toSafeHref("http://example.com")).toBe("http://example.com");
    expect(toSafeHref("mailto:test@example.com")).toBe(
      "mailto:test@example.com",
    );
    expect(toSafeHref("javascript:alert(1)")).toBeNull();
    expect(toSafeHref("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(toSafeHref("vbscript:msgbox(1)")).toBeNull();
    expect(toSafeHref("/relative/path")).toBeNull();
    expect(toSafeHref("")).toBeNull();
    expect(toSafeHref(null)).toBeNull();
  });

  it("validates mailto addresses safely", () => {
    expect(toSafeMailto("hello@example.com")).toBe("mailto:hello@example.com");
    expect(toSafeMailto("bad email")).toBeNull();
    expect(toSafeMailto("a<b@example.com")).toBeNull();
    expect(toSafeMailto("")).toBeNull();
  });
});

describe("stamp-storage", () => {
  it("recovers cleanly to an empty Set when localStorage contains corrupt JSON", () => {
    window.localStorage.setItem(SEEN_STORAGE_KEY, "{not valid json");
    expect(loadSeenIds().size).toBe(0);
  });

  it("recovers cleanly to an empty Set when localStorage.sojourner_seen is a non-array", () => {
    window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify({ a: 1 }));
    expect(loadSeenIds().size).toBe(0);
  });

  it("swallows security/quota errors when localStorage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });

    expect(loadSeenIds().size).toBe(0);
    expect(() => saveSeenIds(new Set(["proj-convoy"]))).not.toThrow();
  });

  it("persists and reloads valid string IDs", () => {
    saveSeenIds(new Set(["proj-convoy", "proj-shopa"]));
    const loaded = loadSeenIds();
    expect(loaded.has("proj-convoy")).toBe(true);
    expect(loaded.has("proj-shopa")).toBe(true);
    expect(loaded.size).toBe(2);
  });
});

describe("VoyageShell", () => {
  it("renders upright @sojournerbuilds/mark header dial, theme toggle, and /manifest link", async () => {
    const user = userEvent.setup();
    render(<VoyageShell data={SEED_VOYAGE_DATA} />);

    // Upright waymark token rendered with explicit theme lock (not "auto")
    const tokenSvg = document.querySelector("header svg.sj-token");
    expect(tokenSvg).not.toBeNull();
    expect(tokenSvg?.getAttribute("data-sj-theme")).toBe("light");

    // Wordmark & Manifest link
    expect(screen.getByText("Sojourner")).toBeInTheDocument();
    const manifestLink = screen.getByRole("link", { name: /manifest/i });
    expect(manifestLink).toHaveAttribute("href", "/manifest");

    // Dismiss intro to interact with header controls cleanly
    await user.click(
      screen.getByRole("button", { name: /explore the map freely/i }),
    );

    // Theme toggle flips to dark, updates html[data-theme], persists, and updates token theme
    const themeToggle = screen.getByRole("button", { name: /dark/i });
    await user.click(themeToggle);

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(tokenSvg?.getAttribute("data-sj-theme")).toBe("dark");
  });

  it("shows corrupt localStorage recovery and safe 0 of 7 passport stamps readout", () => {
    window.localStorage.setItem(SEEN_STORAGE_KEY, "{{corrupt");
    render(<VoyageShell data={SEED_VOYAGE_DATA} />);
    expect(screen.getByText(/0 of 7 passport stamps/i)).toBeInTheDocument();
  });

  it("blocks ArrowRight behind the open Intro dialog", () => {
    render(<VoyageShell data={SEED_VOYAGE_DATA} />);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(
      within(dialog).getByText(/the sojourner's log/i),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowRight" });

    // Intro stays open and no Stop detail panel opens behind it
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /home ground/i }),
    ).not.toBeInTheDocument();
  });

  it("begins at Stop 1, stamps Stop 1 after opening all entries, and persists to localStorage", async () => {
    const user = userEvent.setup();
    render(<VoyageShell data={SEED_VOYAGE_DATA} />);

    await user.click(
      screen.getByRole("button", { name: /begin the voyage/i }),
    );

    // Intro closed, Stop 1 active
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", {
        name: /home ground: what i build from nigeria/i,
      }),
    ).toBeInTheDocument();

    const stop1Entries = getEntriesForStop(SEED_VOYAGE_DATA, "africa");
    for (const entry of stop1Entries) {
      const entryBtn = await screen.findByRole("button", {
        name: new RegExp(entry.file_name.replace(".", "\\."), "i"),
      });
      await user.click(entryBtn);
      await screen.findByRole("heading", {
        name: new RegExp(entry.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
      });
      // Verify private vs public repo honesty inside entry details
      if (entry.repo_visibility === "private") {
        expect(screen.getByText(/private repo/i)).toBeInTheDocument();
      }
      // Return to entry list before opening the next entry
      await user.click(screen.getByRole("button", { name: /back to stop/i }));
      await waitFor(() => {
        expect(
          screen.queryByRole("button", { name: /back to stop/i }),
        ).not.toBeInTheDocument();
      });
    }

    expect(screen.getByText(/1 of 7 passport stamps/i)).toBeInTheDocument();
    const persisted = JSON.parse(
      window.localStorage.getItem(SEEN_STORAGE_KEY) ?? "[]",
    ) as string[];
    for (const entry of stop1Entries) {
      expect(persisted).toContain(entry.id);
    }
  });

  it("skips Intro on #europe deep-link and lands directly on Stop 3", () => {
    window.location.hash = "#europe";
    render(<VoyageShell data={SEED_VOYAGE_DATA} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /the writing desk/i }),
    ).toBeInTheDocument();
  });

  it("opens Voyage Finale on ArrowRight from Stop 7 with honest session vs persistent counts", async () => {
    // Pretend visitor earned Stop 1 stamp on a previous visit
    const stop1Ids = getEntriesForStop(SEED_VOYAGE_DATA, "africa").map(
      (e) => e.id,
    );
    window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(stop1Ids));
    // Jump directly to Stop 7 via deep link (only 1 Stop visited this visit, 0 files opened)
    window.location.hash = "#antarctica";

    render(<VoyageShell data={SEED_VOYAGE_DATA} />);
    expect(
      screen.getByRole("heading", { name: /say hello/i }),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowRight" });

    const finale = screen.getByRole("dialog");
    expect(finale).toHaveAttribute("aria-modal", "true");
    // Session honesty: 1 of 7 stops visited this visit, 0 files opened this visit
    expect(
      within(finale).getByText(/1\s*of\s*7\s*stops visited/i),
    ).toBeInTheDocument();
    expect(
      within(finale).getByText(/0\s*log entries opened/i),
    ).toBeInTheDocument();
    // Persistent total Passport Stamps still reflects previous visit
    expect(
      within(finale).getByText(/1\s*of\s*7\s*passport\s*stamps/i),
    ).toBeInTheDocument();
    // Does NOT falsely claim all 7 chapters were followed
    expect(within(finale).queryByText(/sailed all seven stops/i)).not.toBeInTheDocument();

    // Arrow keys do NOT move map behind open Finale dialog
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /say hello/i }),
    ).toBeInTheDocument();

    // Escape closes the Voyage Finale and leaves Stop 7 open
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", { name: /say hello/i }),
    ).toBeInTheDocument();
  });

  it("rejects unsafe javascript: URLs across rendered Detail Panel and Finale links", async () => {
    const user = userEvent.setup();
    const unsafeData = {
      ...SEED_VOYAGE_DATA,
      profile: {
        ...SEED_VOYAGE_DATA.profile,
        socials: {
          ...SEED_VOYAGE_DATA.profile.socials,
          email: "bad email with spaces",
          github: "javascript:alert(3)",
        },
      },
      entries: SEED_VOYAGE_DATA.entries.map((entry) =>
        entry.id === "proj-tumssoles"
          ? {
              ...entry,
              live_url: "javascript:alert(1)",
              repo_url: "javascript:alert(2)",
            }
          : entry,
      ),
    };

    window.location.hash = "#africa";
    render(<VoyageShell data={unsafeData} />);

    await user.click(screen.getByRole("button", { name: /tumssoles\.md/i }));
    await screen.findByRole("heading", { name: /^tumsoles$/i });

    expect(
      screen.queryByRole("link", { name: /open live link/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /public repo/i }),
    ).not.toBeInTheDocument();

    const anchors = Array.from(document.querySelectorAll("a[href]"));
    expect(
      anchors.some((a) =>
        (a.getAttribute("href") ?? "").toLowerCase().startsWith("javascript:"),
      ),
    ).toBe(false);

    // Check Stop 7 contact.txt social link filtering
    await user.click(screen.getByRole("button", { name: /7\.\s*say hello/i }));
    const contactBtn = await screen.findByRole("button", {
      name: /contact\.txt/i,
    });
    await user.click(contactBtn);
    await screen.findByRole("heading", { name: /^contact$/i });

    expect(
      screen.queryByRole("link", { name: /^github$/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /^email$/i }),
    ).not.toBeInTheDocument();

    // Check Finale suppresses unsafe mailto link too
    fireEvent.keyDown(window, { key: "ArrowRight" });
    const finale = await screen.findByRole("dialog");
    expect(
      within(finale).queryByRole("link", { name: /get in touch/i }),
    ).not.toBeInTheDocument();
  });

  it("follows Escape hierarchy: overlay -> open Log Entry -> Detail Panel (Whole Map)", async () => {
    const user = userEvent.setup();
    render(<VoyageShell data={SEED_VOYAGE_DATA} />);

    // 1. Escape closes Intro overlay
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    // Open Stop 1 and open its first Log Entry
    await user.click(screen.getByRole("button", { name: /1.*home projects/i }));
    await user.click(screen.getByRole("button", { name: /convoy\.md/i }));
    expect(
      await screen.findByRole("heading", { name: /^convoy$/i }),
    ).toBeInTheDocument();

    // 2. Escape closes open Log Entry back to Stop list
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: /^convoy$/i }),
      ).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", {
        name: /home ground: what i build from nigeria/i,
      }),
    ).toBeInTheDocument();

    // 3. Escape closes Detail Panel and returns to Whole Map
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => {
      expect(
        screen.queryByRole("heading", {
          name: /home ground: what i build from nigeria/i,
        }),
      ).not.toBeInTheDocument();
    });
  });

  it("groups Experience and Education headings inside Stop 5 while keeping entries openable", async () => {
    window.location.hash = "#oceania";
    render(<VoyageShell data={SEED_VOYAGE_DATA} />);

    const panel = screen.getByRole("complementary");
    expect(
      within(panel).getByRole("heading", { name: /^experience$/i, level: 3 }),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("heading", { name: /^education$/i, level: 3 }),
    ).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: /bsc-computer-science\.edu/i }),
    ).toBeInTheDocument();
  });

  it("filters Log Entries via #q search, announces count, and jumps to selected result", async () => {
    const user = userEvent.setup();
    render(<VoyageShell data={SEED_VOYAGE_DATA} />);

    await user.click(
      screen.getByRole("button", { name: /explore the map freely/i }),
    );

    const searchInput = document.querySelector("#q") as HTMLInputElement;
    expect(searchInput).not.toBeNull();

    await user.type(searchInput, "BERTScore");

    expect(screen.getByText(/^1 result$/i)).toBeInTheDocument();
    expect(
      screen.getByText(/1 result found for bertscore/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /nlp-paper\.pdf/i }));

    expect(
      screen.getByRole("heading", {
        name: /hybrid zero-shot nlp pipeline/i,
      }),
    ).toBeInTheDocument();
  });

  it("toggles sound state with aria-pressed and handles reduced motion safely", async () => {
    prefersReducedMotion = true;
    const user = userEvent.setup();
    render(<VoyageShell data={SEED_VOYAGE_DATA} />);

    await user.click(
      screen.getByRole("button", { name: /explore the map freely/i }),
    );

    const soundBtn = screen.getByRole("button", { name: /sound/i });
    expect(soundBtn).toHaveAttribute("aria-pressed", "false");

    await act(async () => {
      await user.click(soundBtn);
    });
    expect(soundBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("hides footer Stop bar scrollbar and scrolls the active Stop pill into view safely", async () => {
    const scrollSpy = vi.fn();
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollSpy;

    try {
      const { unmount } = render(
        <StopBar
          stops={SEED_VOYAGE_DATA.stops}
          activeStopId="asia"
          stampedStopIds={new Set()}
          lastStampedStopId={null}
          stampsCount={0}
          reducedMotion={true}
          onSelectStop={() => {}}
          onPrevious={() => {}}
          onNext={() => {}}
        />,
      );

      const nav = screen.getByRole("navigation", { name: /voyage stops/i });
      expect(nav.className).toContain("scrollbar-none");
      expect(scrollSpy).toHaveBeenLastCalledWith({
        behavior: "auto",
        inline: "center",
        block: "nearest",
      });
      unmount();

      render(
        <StopBar
          stops={SEED_VOYAGE_DATA.stops}
          activeStopId="oceania"
          stampedStopIds={new Set()}
          lastStampedStopId={null}
          stampsCount={0}
          reducedMotion={false}
          onSelectStop={() => {}}
          onPrevious={() => {}}
          onNext={() => {}}
        />,
      );
      expect(scrollSpy).toHaveBeenLastCalledWith({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView;
    }
  });
});
