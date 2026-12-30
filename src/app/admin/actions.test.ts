import { beforeEach, describe, expect, it, vi } from "vitest";
import { SEED_VOYAGE_DATA } from "@/lib/repository/seed-data";

const mockRequireKeeper = vi.fn();
const mockCreateServerSupabaseClient = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock("@/lib/supabase/guard", async () => {
  const actual = await vi.importActual<typeof import("@/lib/supabase/guard")>(
    "@/lib/supabase/guard",
  );
  return {
    ...actual,
    requireKeeper: (...args: unknown[]) => mockRequireKeeper(...args),
  };
});

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: (...args: unknown[]) =>
    mockCreateServerSupabaseClient(...args),
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

import { UnauthorizedKeeperError } from "@/lib/supabase/guard";
import {
  deleteEntryAction,
  signInKeeperAction,
  signOutKeeperAction,
  toggleEntryPublishedAction,
  updateProfileAction,
  updateStopAction,
  upsertEntryAction,
} from "./actions";

function createMockSupabase() {
  const upsert = vi.fn().mockResolvedValue({ error: null });
  const eqForUpdate = vi.fn().mockResolvedValue({ error: null });
  const update = vi.fn().mockReturnValue({ eq: eqForUpdate });
  const eqForDelete = vi.fn().mockResolvedValue({ error: null });
  const del = vi.fn().mockReturnValue({ eq: eqForDelete });
  const maybeSingle = vi.fn().mockResolvedValue({
    data: { user_id: "keeper-1" },
    error: null,
  });
  const eqForSelect = vi.fn().mockReturnValue({ maybeSingle });
  const select = vi.fn().mockReturnValue({ eq: eqForSelect });

  const from = vi.fn().mockReturnValue({
    upsert,
    update,
    delete: del,
    select,
  });

  const signInWithPassword = vi.fn().mockResolvedValue({
    data: { user: { id: "keeper-1", email: "keeper@example.com" } },
    error: null,
  });
  const signOut = vi.fn().mockResolvedValue({ error: null });

  return {
    client: {
      from,
      auth: {
        signInWithPassword,
        signOut,
      },
    },
    spies: {
      from,
      upsert,
      update,
      eqForUpdate,
      del,
      eqForDelete,
      select,
      eqForSelect,
      maybeSingle,
      signInWithPassword,
      signOut,
    },
  };
}

const VALID_ENTRY = {
  id: "proj-test-log-entry",
  stop_id: "europe" as const,
  kind: "project" as const,
  file_name: "test_log_entry.md",
  title: "Test Log Entry",
  subtitle: "A verified Voyager build.",
  body_paragraphs: ["Built with careful domain invariants."],
  metrics: [{ label: "Status", value: "Live" }],
  tags: ["TypeScript", "Next.js"],
  period_label: "2025",
  platform: null,
  live_url: "https://example.com/app",
  repo_url: "https://github.com/example/app",
  repo_visibility: "public" as const,
  featured_in_manifest: true,
  published: true,
  sort_order: 1,
};

const VALID_STOP = {
  ...SEED_VOYAGE_DATA.stops[0],
  title: "Updated Home Port",
  color: "#c26d3a",
  longitude: 3.3792,
  latitude: 6.5244,
};

const VALID_PROFILE = {
  ...SEED_VOYAGE_DATA.profile,
};

describe("Keeper Server Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireKeeper.mockResolvedValue({
      userId: "keeper-1",
      email: "keeper@example.com",
    });
  });

  describe("authorization guard", () => {
    it("rejects unauthenticated or non-Keeper callers without touching DB or revalidating", async () => {
      const { client, spies } = createMockSupabase();
      mockCreateServerSupabaseClient.mockResolvedValue(client);
      mockRequireKeeper.mockRejectedValue(
        new UnauthorizedKeeperError("Keeper access required."),
      );

      const results = await Promise.all([
        upsertEntryAction(VALID_ENTRY),
        deleteEntryAction("proj-test-log-entry"),
        toggleEntryPublishedAction("proj-test-log-entry", false),
        updateStopAction(VALID_STOP),
        updateProfileAction(VALID_PROFILE),
      ]);

      for (const result of results) {
        expect(result.ok).toBe(false);
        if (!result.ok) {
          expect(result.error).toMatch(/keeper/i);
        }
      }

      expect(mockCreateServerSupabaseClient).not.toHaveBeenCalled();
      expect(spies.from).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });
  });

  describe("URL security and entry invariants", () => {
    it.each(["javascript:alert(1)", "data:text/html,<script>alert(1)</script>"])(
      "rejects unsafe URL %s in live_url, repo_url, and profile socials",
      async (unsafeUrl) => {
        const { client, spies } = createMockSupabase();
        mockCreateServerSupabaseClient.mockResolvedValue(client);

        const liveRes = await upsertEntryAction({
          ...VALID_ENTRY,
          live_url: unsafeUrl,
        });
        expect(liveRes.ok).toBe(false);

        const repoRes = await upsertEntryAction({
          ...VALID_ENTRY,
          repo_url: unsafeUrl,
        });
        expect(repoRes.ok).toBe(false);

        const profileRes = await updateProfileAction({
          ...VALID_PROFILE,
          socials: {
            ...VALID_PROFILE.socials,
            github: unsafeUrl,
          },
        });
        expect(profileRes.ok).toBe(false);

        expect(spies.from).not.toHaveBeenCalled();
        expect(mockRevalidatePath).not.toHaveBeenCalled();
      },
    );

    it("rejects repo_visibility 'public' when repo_url is empty", async () => {
      const { client, spies } = createMockSupabase();
      mockCreateServerSupabaseClient.mockResolvedValue(client);

      const res = await upsertEntryAction({
        ...VALID_ENTRY,
        repo_visibility: "public",
        repo_url: "",
      });

      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error).toMatch(/repo_url/i);
      }
      expect(spies.from).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });
  });

  describe("upsertEntryAction", () => {
    it("upserts a valid Log Entry and revalidates /, /manifest, and /admin", async () => {
      const { client, spies } = createMockSupabase();
      mockCreateServerSupabaseClient.mockResolvedValue(client);

      const res = await upsertEntryAction(VALID_ENTRY);

      expect(res).toEqual({ ok: true });
      expect(spies.from).toHaveBeenCalledWith("entries");
      expect(spies.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          id: VALID_ENTRY.id,
          stop_id: VALID_ENTRY.stop_id,
          live_url: VALID_ENTRY.live_url,
          repo_url: VALID_ENTRY.repo_url,
          repo_visibility: "public",
          updated_at: expect.any(String),
        }),
        { onConflict: "id" },
      );
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/manifest");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin");
    });

    it("surfaces Supabase errors without revalidating", async () => {
      const { client, spies } = createMockSupabase();
      spies.upsert.mockResolvedValueOnce({
        error: { message: "RLS policy denied" },
      });
      mockCreateServerSupabaseClient.mockResolvedValue(client);

      const res = await upsertEntryAction(VALID_ENTRY);

      expect(res).toEqual({ ok: false, error: "RLS policy denied" });
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });
  });

  describe("deleteEntryAction", () => {
    it("deletes a Log Entry by id and revalidates", async () => {
      const { client, spies } = createMockSupabase();
      mockCreateServerSupabaseClient.mockResolvedValue(client);

      const res = await deleteEntryAction("proj-test-log-entry");

      expect(res).toEqual({ ok: true });
      expect(spies.from).toHaveBeenCalledWith("entries");
      expect(spies.del).toHaveBeenCalled();
      expect(spies.eqForDelete).toHaveBeenCalledWith("id", "proj-test-log-entry");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/manifest");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin");
    });

    it("rejects empty entry id without mutating DB", async () => {
      const { client, spies } = createMockSupabase();
      mockCreateServerSupabaseClient.mockResolvedValue(client);

      const res = await deleteEntryAction("   ");

      expect(res.ok).toBe(false);
      expect(spies.from).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });
  });

  describe("toggleEntryPublishedAction", () => {
    it("updates published flag on the Log Entry and revalidates", async () => {
      const { client, spies } = createMockSupabase();
      mockCreateServerSupabaseClient.mockResolvedValue(client);

      const res = await toggleEntryPublishedAction("proj-test-log-entry", false);

      expect(res).toEqual({ ok: true });
      expect(spies.from).toHaveBeenCalledWith("entries");
      expect(spies.update).toHaveBeenCalledWith(
        expect.objectContaining({
          published: false,
          updated_at: expect.any(String),
        }),
      );
      expect(spies.eqForUpdate).toHaveBeenCalledWith("id", "proj-test-log-entry");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/manifest");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin");
    });
  });

  describe("updateStopAction", () => {
    it("rejects invalid hex colors and out-of-bounds latitude/longitude", async () => {
      const { client, spies } = createMockSupabase();
      mockCreateServerSupabaseClient.mockResolvedValue(client);

      const badColor = await updateStopAction({
        ...VALID_STOP,
        color: "not-a-hex",
      });
      expect(badColor.ok).toBe(false);

      const badLng = await updateStopAction({
        ...VALID_STOP,
        longitude: 200,
      });
      expect(badLng.ok).toBe(false);

      const badLat = await updateStopAction({
        ...VALID_STOP,
        latitude: -90,
      });
      expect(badLat.ok).toBe(false);

      expect(spies.from).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("updates a valid Stop and revalidates /, /manifest, and /admin", async () => {
      const { client, spies } = createMockSupabase();
      mockCreateServerSupabaseClient.mockResolvedValue(client);

      const res = await updateStopAction(VALID_STOP);

      expect(res).toEqual({ ok: true });
      expect(spies.from).toHaveBeenCalledWith("stops");
      expect(spies.update).toHaveBeenCalledWith(
        expect.objectContaining({
          title: VALID_STOP.title,
          color: VALID_STOP.color,
          longitude: VALID_STOP.longitude,
          latitude: VALID_STOP.latitude,
          updated_at: expect.any(String),
        }),
      );
      expect(spies.eqForUpdate).toHaveBeenCalledWith("id", VALID_STOP.id);
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/manifest");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin");
    });
  });

  describe("updateProfileAction", () => {
    it("updates profile_settings row id = 1 and revalidates /, /manifest, and /admin", async () => {
      const { client, spies } = createMockSupabase();
      mockCreateServerSupabaseClient.mockResolvedValue(client);

      const res = await updateProfileAction(VALID_PROFILE);

      expect(res).toEqual({ ok: true });
      expect(spies.from).toHaveBeenCalledWith("profile_settings");
      expect(spies.update).toHaveBeenCalledWith(
        expect.objectContaining({
          full_name: VALID_PROFILE.full_name,
          socials: VALID_PROFILE.socials,
          updated_at: expect.any(String),
        }),
      );
      expect(spies.eqForUpdate).toHaveBeenCalledWith("id", 1);
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/manifest");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin");
    });
  });

  describe("signInKeeperAction & signOutKeeperAction", () => {
    it("signs in an authorized Keeper and revalidates /admin", async () => {
      const { client, spies } = createMockSupabase();
      mockCreateServerSupabaseClient.mockResolvedValue(client);

      const res = await signInKeeperAction("keeper@example.com", "secret-pass");

      expect(res).toEqual({ ok: true });
      expect(spies.signInWithPassword).toHaveBeenCalledWith({
        email: "keeper@example.com",
        password: "secret-pass",
      });
      expect(spies.from).toHaveBeenCalledWith("admin_users");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin");
    });

    it("signs out and rejects a signed-in user who is not in public.admin_users", async () => {
      const { client, spies } = createMockSupabase();
      spies.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
      mockCreateServerSupabaseClient.mockResolvedValue(client);

      const res = await signInKeeperAction("visitor@example.com", "secret-pass");

      expect(res.ok).toBe(false);
      expect(spies.signOut).toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("signs out the Keeper and revalidates /admin", async () => {
      const { client, spies } = createMockSupabase();
      mockCreateServerSupabaseClient.mockResolvedValue(client);

      const res = await signOutKeeperAction();

      expect(res).toEqual({ ok: true });
      expect(spies.signOut).toHaveBeenCalled();
      expect(mockRevalidatePath).toHaveBeenCalledWith("/admin");
    });
  });
});
