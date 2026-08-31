import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { DashboardView } from "@/components/dashboard-view";
import { GuildSwitcher } from "@/components/guild-switcher";
import { DEMO_GUILD_ID } from "@/lib/constants";
import { canAccessGuild, listAccessibleGuilds, loadDashboard } from "@/lib/data/dashboard";
import { discordConfigured, stripeConfigured } from "@/lib/plan";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ guild?: string; notice?: string; checkout?: string }>;
}) {
  const params = await searchParams;
  const session = await getSession();
  const guilds = await listAccessibleGuilds(session);
  const requested = params.guild ?? DEMO_GUILD_ID;
  const guildId = canAccessGuild(session, requested) ? requested : DEMO_GUILD_ID;
  const data = await loadDashboard(guildId);

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader session={session} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {params.notice === "discord-unconfigured" && (
          <p className="mb-4 rounded-lg border border-line px-4 py-3 text-sm text-muted">
            Discord env vars are unset. The sample dashboard still works.
          </p>
        )}
        {params.checkout === "success" && (
          <p className="mb-4 rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
            Stripe Checkout completed. Paid features unlock after the webhook marks this server.
          </p>
        )}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <GuildSwitcher
            guildId={guildId}
            guilds={guilds.map((guild) => ({
              id: guild.id,
              name: guild.name,
              isDemo: guild.isDemo,
            }))}
          />
          <div className="flex gap-2 text-sm">
            <Link href={`/dashboard/settings?guild=${guildId}`} className="rounded-md border border-line px-3 py-1.5">
              Settings
            </Link>
            {discordConfigured() && (
              <Link href="/api/auth/discord?install=1" className="rounded-md border border-line px-3 py-1.5">
                Add another server
              </Link>
            )}
            {stripeConfigured() && data && !data.guild.isDemo && data.guild.plan === "free" && (
              <form action="/api/stripe/checkout" method="post">
                <input type="hidden" name="guildId" value={guildId} />
                <button className="rounded-md bg-accent px-3 py-1.5 font-medium text-accent-ink" type="submit">
                  Upgrade $29/mo
                </button>
              </form>
            )}
          </div>
        </div>

        {data ? (
          <DashboardView
            guildName={data.guild.name}
            plan={data.guild.plan}
            historyDays={data.guild.historyDays}
            isSample={data.guild.isDemo}
            stripeBypass={data.guild.stripeBypass}
            summary={data.summary}
          />
        ) : (
          <div className="rounded-xl border border-line bg-bg-card p-8 text-sm text-muted">
            No data yet. Run <code className="font-mono text-ink">npx prisma db push && npm run db:seed</code>{" "}
            to load the sample guild.
          </div>
        )}
      </main>
    </div>
  );
}
