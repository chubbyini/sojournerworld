"use server";

import { revalidatePath } from "next/cache";
import { z, type ZodError } from "zod";
import {
  entryInputSchema,
  profileUpdateSchema,
  stopUpdateSchema,
} from "@/domain/schemas";
import { requireKeeper, UnauthorizedKeeperError } from "@/lib/supabase/guard";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type ActionResult<T = undefined> = T extends undefined
  ? { ok: true } | { ok: false; error: string }
  : { ok: true; data: T } | { ok: false; error: string };

const entryIdSchema = z.string().trim().min(1, "Entry id is required.");
const publishedSchema = z.boolean();
const signInCredentialsSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

function revalidateVoyagePaths(): void {
  revalidatePath("/");
  revalidatePath("/manifest");
  revalidatePath("/admin");
}

function formatZodError(error: ZodError): string {
  const issue = error.issues[0];
  if (!issue) {
    return "Validation failed.";
  }

  const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
  return `${path}${issue.message}`;
}

function toActionError(err: unknown): { ok: false; error: string } {
  if (err instanceof UnauthorizedKeeperError) {
    return { ok: false, error: err.message };
  }

  return {
    ok: false,
    error: err instanceof Error ? err.message : "Unexpected Keeper action error.",
  };
}

export async function upsertEntryAction(raw: unknown): Promise<ActionResult> {
  try {
    await requireKeeper();
  } catch (err) {
    return toActionError(err);
  }

  const parsed = entryInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error) };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from("entries").upsert(
      {
        ...parsed.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidateVoyagePaths();
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function deleteEntryAction(id: string): Promise<ActionResult> {
  try {
    await requireKeeper();
  } catch (err) {
    return toActionError(err);
  }

  const parsedId = entryIdSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: formatZodError(parsedId.error) };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from("entries")
      .delete()
      .eq("id", parsedId.data);

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidateVoyagePaths();
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function toggleEntryPublishedAction(
  id: string,
  published: boolean,
): Promise<ActionResult> {
  try {
    await requireKeeper();
  } catch (err) {
    return toActionError(err);
  }

  const parsedId = entryIdSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: formatZodError(parsedId.error) };
  }

  const parsedPublished = publishedSchema.safeParse(published);
  if (!parsedPublished.success) {
    return { ok: false, error: formatZodError(parsedPublished.error) };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from("entries")
      .update({
        published: parsedPublished.data,
        updated_at: new Date().toISOString(),
      })
      .eq("id", parsedId.data);

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidateVoyagePaths();
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateStopAction(raw: unknown): Promise<ActionResult> {
  try {
    await requireKeeper();
  } catch (err) {
    return toActionError(err);
  }

  const parsed = stopUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error) };
  }

  try {
    const { id, ...fields } = parsed.data;
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from("stops")
      .update({
        ...fields,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidateVoyagePaths();
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateProfileAction(raw: unknown): Promise<ActionResult> {
  try {
    await requireKeeper();
  } catch (err) {
    return toActionError(err);
  }

  const parsed = profileUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error) };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from("profile_settings")
      .update({
        ...parsed.data,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidateVoyagePaths();
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function signInKeeperAction(
  email: string,
  password: string,
): Promise<ActionResult> {
  const parsed = signInCredentialsSchema.safeParse({ email, password });
  if (!parsed.success) {
    return { ok: false, error: formatZodError(parsed.error) };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return { ok: false, error: error?.message ?? "Invalid credentials." };
    }

    const { data: adminRow, error: adminError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (adminError || !adminRow) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error: "This account is not authorized as a Keeper.",
      };
    }

    revalidatePath("/admin");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function signOutKeeperAction(): Promise<ActionResult> {
  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidatePath("/admin");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}
