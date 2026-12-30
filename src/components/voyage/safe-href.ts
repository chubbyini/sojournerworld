import { safeUrlSchema } from "@/domain/schemas";

export function toSafeHref(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const result = safeUrlSchema.safeParse(raw);
  return result.success ? result.data : null;
}

export function toSafeMailto(email: string | null | undefined): string | null {
  if (!email) return null;
  const trimmed = email.trim();
  if (!trimmed || /[\s<>]/.test(trimmed)) return null;
  return toSafeHref(`mailto:${trimmed}`);
}
