import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SEED_VOYAGE_DATA } from "@/lib/repository/seed-data";
import type { LogEntry } from "@/domain/types";
import { EntryForm } from "./entry-form";
import { SetupNotice } from "./setup-notice";

const STOPS = SEED_VOYAGE_DATA.stops;

const SAMPLE_ENTRY: LogEntry = {
  id: "proj-sample-chart",
  stop_id: "europe",
  kind: "project",
  file_name: "sample_chart.md",
  title: "Sample Chart",
  subtitle: "Cartographic build for field notes",
  body_paragraphs: [
    "First paragraph about the architecture.",
    "Second paragraph about the outcome.",
  ],
  metrics: [
    { label: "Latency", value: "120ms" },
    { label: "Coverage", value: "96%" },
  ],
  tags: ["TypeScript", "Next.js"],
  period_label: "2025",
  platform: "Web",
  live_url: "https://example.com/sample",
  repo_url: "https://github.com/example/sample",
  repo_visibility: "public",
  featured_in_manifest: true,
  published: true,
  sort_order: 2,
};

describe("EntryForm", () => {
  it("renders all EntryForm fields cleanly with initial defaults", () => {
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });

    render(
      <EntryForm
        stops={STOPS}
        defaultKind="essay"
        defaultStopId="asia"
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByLabelText(/^stop$/i)).toHaveValue("asia");
    expect(screen.getByLabelText(/^kind$/i)).toHaveValue("essay");
    expect(screen.getByLabelText(/entry id/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/file name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^title$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^subtitle$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/body paragraphs/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /add metric/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^tags$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/period label/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^platform$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/live url/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/repo visibility/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/repo url/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/featured in ship's manifest/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^published$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/sort order/i)).toBeInTheDocument();
  });

  it("adds and removes repeatable metric rows and reflects them in the submitted payload", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });

    render(
      <EntryForm
        stops={STOPS}
        initialEntry={SAMPLE_ENTRY}
        onSubmit={onSubmit}
      />,
    );

    // Starts with 2 metric rows from SAMPLE_ENTRY
    const metricsRegion = screen.getByRole("group", { name: /metrics/i });
    expect(
      within(metricsRegion).getAllByRole("textbox", { name: /metric label/i }),
    ).toHaveLength(2);

    // Remove the second row (Coverage: 96%)
    const removeButtons = within(metricsRegion).getAllByRole("button", {
      name: /remove/i,
    });
    await user.click(removeButtons[1]);
    expect(
      within(metricsRegion).getAllByRole("textbox", { name: /metric label/i }),
    ).toHaveLength(1);

    // Add a new metric row
    await user.click(
      within(metricsRegion).getByRole("button", { name: /add metric/i }),
    );
    const labelInputs = within(metricsRegion).getAllByRole("textbox", {
      name: /metric label/i,
    });
    const valueInputs = within(metricsRegion).getAllByRole("textbox", {
      name: /metric value/i,
    });
    expect(labelInputs).toHaveLength(2);

    await user.type(labelInputs[1], "Uptime");
    await user.type(valueInputs[1], "99.9%");

    await user.click(screen.getByRole("button", { name: /save entry/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        id: SAMPLE_ENTRY.id,
        metrics: [
          { label: "Latency", value: "120ms" },
          { label: "Uptime", value: "99.9%" },
        ],
      }),
    );
  });

  it("shows an inline error and skips onSubmit when live URL uses javascript:", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });

    render(
      <EntryForm
        stops={STOPS}
        initialEntry={SAMPLE_ENTRY}
        onSubmit={onSubmit}
      />,
    );

    const liveUrlInput = screen.getByLabelText(/live url/i);
    await user.clear(liveUrlInput);
    await user.type(liveUrlInput, "javascript:alert(1)");

    await user.click(screen.getByRole("button", { name: /save entry/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      /https:, http:, or mailto:/i,
    );
    expect(liveUrlInput).toHaveAttribute("aria-invalid", "true");
  });

  it("shows an inline error when repo_visibility is public without a repo_url", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });

    render(
      <EntryForm
        stops={STOPS}
        initialEntry={{ ...SAMPLE_ENTRY, repo_url: null, repo_visibility: "none" }}
        onSubmit={onSubmit}
      />,
    );

    await user.selectOptions(screen.getByLabelText(/repo visibility/i), "public");
    await user.click(screen.getByRole("button", { name: /save entry/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/repo_url/i);
  });

  it("normalizes blank-line paragraphs, tags, optional fields, and sort order on valid submit", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });

    render(
      <EntryForm
        stops={STOPS}
        defaultStopId="oceania"
        defaultKind="idea"
        onSubmit={onSubmit}
      />,
    );

    await user.type(screen.getByLabelText(/^title$/i), "  Tidal Waypoints  ");
    await user.type(screen.getByLabelText(/file name/i), "  tidal_waypoints.md  ");
    await user.type(
      screen.getByLabelText(/^subtitle$/i),
      "  Offline chart caching concept  ",
    );
    await user.type(
      screen.getByLabelText(/body paragraphs/i),
      "First paragraph.\n\n  Second paragraph.  \n\n\n",
    );
    await user.type(
      screen.getByLabelText(/^tags$/i),
      " Cartography ,  Offline, , PWA ",
    );
    await user.type(
      screen.getByLabelText(/live url/i),
      "https://example.com/tidal",
    );
    await user.clear(screen.getByLabelText(/sort order/i));
    await user.type(screen.getByLabelText(/sort order/i), "7");
    await user.click(screen.getByLabelText(/featured in ship's manifest/i));
    await user.click(screen.getByLabelText(/^published$/i));

    await user.click(screen.getByRole("button", { name: /save entry/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const payload = onSubmit.mock.calls[0][0] as LogEntry;
    expect(payload).toEqual({
      id: "idea-tidal-waypoints",
      stop_id: "oceania",
      kind: "idea",
      file_name: "tidal_waypoints.md",
      title: "Tidal Waypoints",
      subtitle: "Offline chart caching concept",
      body_paragraphs: ["First paragraph.", "Second paragraph."],
      metrics: [],
      tags: ["Cartography", "Offline", "PWA"],
      period_label: null,
      platform: null,
      live_url: "https://example.com/tidal",
      repo_url: null,
      repo_visibility: "none",
      featured_in_manifest: true,
      published: false,
      sort_order: 7,
    });
  });

  it("supports two-step inline confirmation for deleting an existing entry", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });
    const onDelete = vi.fn().mockResolvedValue({ ok: true });

    render(
      <EntryForm
        stops={STOPS}
        initialEntry={SAMPLE_ENTRY}
        onSubmit={onSubmit}
        onDelete={onDelete}
      />,
    );

    await user.click(screen.getByRole("button", { name: /delete entry/i }));
    expect(onDelete).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /confirm delete/i }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith(SAMPLE_ENTRY.id);
  });
});

describe("SetupNotice", () => {
  it("lists public Supabase env vars and notes no service-role key is required", () => {
    const { container } = render(<SetupNotice />);

    const text = container.textContent ?? "";
    expect(text).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(text).toContain("NEXT_PUBLIC_SUPABASE_ANON_KEY");
    expect(text).toMatch(/no service-role key is required/i);
    expect(text).not.toMatch(/picckr/i);
    expect(text).not.toMatch(/vissionnaire/i);
    expect(text).not.toMatch(/\bjoel\b/i);

    for (const li of container.querySelectorAll("li")) {
      expect(li.textContent ?? "").not.toContain("•");
    }
    expect(text).not.toContain("•");
  });
});
