import Link from "next/link";
import { discordConfigured } from "@/lib/plan";
import type { SessionUser } from "@/lib/session";

export function SiteHeader(props: {
  session: SessionUser | null;
  compact?: boolean;
}) {
  const discord = discordConfigured();
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-medium tracking-tight">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-accent text-accent-ink">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
              <path
                d="M3 8.2 6.2 11.4 13 4.2"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          Coverage
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link href="/dashboard" className="rounded-md px-3 py-1.5 text-muted hover:text-ink">
            Dashboard
          </Link>
          {props.session ? (
            <>
              <span className="hidden text-muted sm:inline">{props.session.username}</span>
              <form action="/api/auth/logout" method="post">
                <button className="rounded-md px-3 py-1.5 text-muted hover:text-ink" type="submit">
                  Log out
                </button>
              </form>
            </>
          ) : discord ? (
            <Link
              href="/api/auth/discord?install=1"
              className="rounded-md bg-accent px-3 py-1.5 font-medium text-accent-ink"
            >
              Add to Discord
            </Link>
          ) : (
            <span className="rounded-md border border-line px-3 py-1.5 text-xs text-muted">
              Discord unconfigured
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
