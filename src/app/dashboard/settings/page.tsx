import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { DEMO_GUILD_ID } from "@/lib/constants";
import { canAccessGuild, loadDashboard } from "@/lib/data/dashboard";
import { discordConfigured, stripeConfigured } from "@/lib/plan";
import { getSession } from "@/lib/session";
import { SettingsForm } from "./settings-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ guild?: string }>;
}) {
  const params = await searchParams;
  const session = await getSession();
  const requested = params.guild ?? DEMO_GUILD_ID;
  const guildId = canAccessGuild(session, requested) ? requested : DEMO_GUILD_ID;
  const data = await loadDashboard(guildId);

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader session={session} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-muted">Settings</p>
            <h1 className="mt-1 text-2xl font-medium tracking-tight">
              {data?.guild.name ?? "Unknown server"}
            </h1>
          </div>
          <Link href={`/dashboard?guild=${guildId}`} className="text-sm text-muted hover:text-ink">
            Back to dashboard
          </Link>
        </div>
        {data ? (
          <SettingsForm
            guildId={data.guild.id}
            isDemo={data.guild.isDemo}
            plan={data.guild.plan}
            storedPlan={data.guild.storedPlan}
            stripeBypass={data.guild.stripeBypass}
            channels={data.channels}
            staffRoleIds={data.guild.staffRoleIds}
            cachedRoles={asRoles(data.guild.cachedRoles)}
            alertChannelId={data.guild.alertChannelId}
            discordEnabled={discordConfigured()}
            stripeEnabled={stripeConfigured()}
          />
        ) : (
          <p className="text-sm text-muted">Seed the database first.</p>
        )}
      </main>
    </div>
  );
}

function asRoles(value: unknown): { id: string; name: string }[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (row): row is { id: string; name: string } =>
      typeof row === "object" &&
      row !== null &&
      "id" in row &&
      "name" in row &&
      typeof row.id === "string" &&
      typeof row.name === "string",
  );
}
