"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signInKeeperAction } from "@/app/admin/actions";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter both your Keeper email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await signInKeeperAction(email.trim(), password);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to sign in right now.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
      {error ? (
        <div
          role="alert"
          className="rounded-md border border-[var(--danger)]/50 bg-[var(--danger)]/10 px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="keeper-email"
          className="block text-sm font-semibold text-[var(--ink)]"
        >
          Email
        </label>
        <input
          id="keeper-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
          placeholder="keeper@example.com"
        />
      </div>

      <div>
        <label
          htmlFor="keeper-password"
          className="block text-sm font-semibold text-[var(--ink)]"
        >
          Password
        </label>
        <input
          id="keeper-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 text-sm text-[var(--ink)]"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="hover-brass-fill inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-md bg-[var(--brass)] px-4 text-sm font-semibold text-[var(--pan)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Signing in..." : "Sign in to Keeper console"}
      </button>

      <p className="text-center text-xs text-[var(--mut)]">
        Private Keeper access only. Public sign-up is disabled.
      </p>
    </form>
  );
}
