import Link from "next/link";
import { SojournerToken } from "@sojournerbuilds/mark/tokens";

export function SetupNotice() {
  return (
    <div className="safe-area-pad min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <div className="px-5 py-12 sm:px-8">
        <main className="mx-auto max-w-2xl rounded-xl border border-[var(--line)] bg-[var(--pan)] p-6 shadow-sm sm:p-10">
          <div className="flex items-center gap-3">
            <SojournerToken
              variant="waymark"
              size={28}
              spinning={false}
              glow={false}
              title="Sojourner Builds waymark"
            />
            <p className="text-xs font-semibold text-[var(--brass)]">
              Keeper Console setup
            </p>
          </div>

        <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl leading-tight tracking-tight text-[var(--ink)]">
          Connect Supabase to unlock the Keeper console
        </h1>

        <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-[var(--mut)]">
          The public Voyage and Ship&apos;s Manifest continue running from verified
          seed records. To sign in as the Keeper and curate Stops, Log Entries,
          and profile details, configure these two public environment variables:
        </p>

        <ul
          aria-label="Required environment variables"
          className="mt-5 space-y-2 rounded-lg border border-[var(--line)] bg-[var(--bg)]/60 p-4 font-mono text-xs sm:text-sm"
        >
          <li className="flex flex-wrap items-center justify-between gap-2">
            <code className="font-semibold text-[var(--ink)]">
              NEXT_PUBLIC_SUPABASE_URL
            </code>
            <span className="font-sans text-xs text-[var(--mut)]">
              Project API URL
            </span>
          </li>
          <li className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)]/60 pt-2">
            <code className="font-semibold text-[var(--ink)]">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>
            <span className="font-sans text-xs text-[var(--mut)]">
              Public anon key
            </span>
          </li>
        </ul>

        <p className="mt-4 rounded-lg border border-[var(--brass-stroke)]/40 bg-[var(--brass)]/10 px-4 py-3 text-sm leading-relaxed text-[var(--ink)]">
          <strong className="font-semibold">No service-role key is required.</strong>{" "}
          Keeper writes are enforced strictly by Supabase Row Level Security
          (RLS) policies and authenticated Keeper session cookies.
        </p>

        <section aria-labelledby="setup-steps-heading" className="mt-6">
          <h2
            id="setup-steps-heading"
            className="font-[family-name:var(--font-display)] text-lg text-[var(--ink)]"
          >
            Checklist
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[var(--mut)]">
            <li>
              Apply{" "}
              <code className="rounded bg-[var(--bg)] px-1.5 py-0.5 font-mono text-xs text-[var(--ink)]">
                supabase/migrations/0001_init.sql
              </code>{" "}
              and{" "}
              <code className="rounded bg-[var(--bg)] px-1.5 py-0.5 font-mono text-xs text-[var(--ink)]">
                supabase/seed.sql
              </code>{" "}
              in your Supabase SQL Editor.
            </li>
            <li>
              Create the Keeper account in Supabase Auth (email/password) and
              insert its user UUID into{" "}
              <code className="rounded bg-[var(--bg)] px-1.5 py-0.5 font-mono text-xs text-[var(--ink)]">
                public.admin_users
              </code>
              .
            </li>
            <li>
              Add{" "}
              <code className="rounded bg-[var(--bg)] px-1.5 py-0.5 font-mono text-xs text-[var(--ink)]">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              and{" "}
              <code className="rounded bg-[var(--bg)] px-1.5 py-0.5 font-mono text-xs text-[var(--ink)]">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              to{" "}
              <code className="rounded bg-[var(--bg)] px-1.5 py-0.5 font-mono text-xs text-[var(--ink)]">
                .env.local
              </code>{" "}
              or your deployment environment, then restart the server.
            </li>
          </ol>
        </section>

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-5">
          <Link
            href="/"
            className="hover-brass inline-flex min-h-[44px] items-center rounded-md border border-[var(--line)] bg-[var(--bg)] px-4 text-sm font-semibold text-[var(--ink)]"
          >
            ← Return to the chart
          </Link>
          <Link
            href="/manifest"
            className="hover-brass inline-flex min-h-[44px] items-center rounded-md border border-[var(--line)] bg-transparent px-4 text-sm font-semibold text-[var(--mut)]"
          >
            Open Ship&apos;s Manifest
          </Link>
        </div>
        </main>
      </div>
    </div>
  );
}
