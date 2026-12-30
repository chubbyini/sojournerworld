"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SojournerToken } from "@sojournerbuilds/mark/tokens";
import { signOutKeeperAction } from "@/app/admin/actions";

interface AdminNavProps {
  keeperEmail?: string | null;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/entries", label: "Entries", exact: false },
  { href: "/admin/stops", label: "Stops", exact: false },
  { href: "/admin/profile", label: "Profile", exact: false },
];

export function AdminNav({ keeperEmail }: AdminNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const result = await signOutKeeperAction();
      if (result.ok) {
        router.push("/admin/login");
        router.refresh();
      }
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="border-b border-[var(--line)] bg-[var(--pan)]/95">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/admin"
            className="inline-flex min-h-[44px] items-center gap-2.5 text-[var(--ink)]"
          >
            <SojournerToken
              variant="waymark"
              size={24}
              spinning={false}
              glow={false}
              title="Sojourner Builds waymark"
            />
            <span className="font-[family-name:var(--font-display)] text-lg tracking-tight">
              Keeper Console
            </span>
          </Link>

          <nav aria-label="Keeper navigation" className="flex flex-wrap items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={
                    active
                      ? "inline-flex min-h-[44px] items-center rounded-md border border-[var(--brass-stroke)] bg-[var(--brass)]/12 px-3 text-sm font-semibold text-[var(--brass)]"
                      : "hover-brass inline-flex min-h-[44px] items-center rounded-md border border-transparent px-3 text-sm font-medium text-[var(--mut)]"
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="hover-brass inline-flex min-h-[44px] items-center rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--ink)]"
          >
            View Voyage
          </Link>
          <Link
            href="/manifest"
            className="hover-brass inline-flex min-h-[44px] items-center rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--ink)]"
          >
            Manifest
          </Link>
          {keeperEmail ? (
            <span className="hidden max-w-[180px] truncate px-2 text-xs text-[var(--mut)] lg:inline">
              {keeperEmail}
            </span>
          ) : null}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="hover-brass inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-[var(--line)] bg-transparent px-3 text-xs font-semibold text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </div>
    </header>
  );
}
