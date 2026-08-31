"use client";

import { useActionState } from "react";
import { refreshDiscord, saveGuildSettings } from "@/app/dashboard/actions";
import { channelTypeLabel } from "@/lib/discord/channels";

type Channel = {
  id: string;
  name: string;
  type: string;
  slaMinutes: number;
  watched: boolean;
};

type Role = { id: string; name: string };

export function SettingsForm(props: {
  guildId: string;
  isDemo: boolean;
  plan: "free" | "paid";
  storedPlan: string;
  stripeBypass: boolean;
  channels: Channel[];
  staffRoleIds: string[];
  cachedRoles: Role[];
  alertChannelId: string | null;
  discordEnabled: boolean;
  stripeEnabled: boolean;
}) {
  const [state, action] = useActionState(
    async (_prev: { error?: string }, formData: FormData) => saveGuildSettings(formData),
    {},
  );

  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="guildId" value={props.guildId} />

      {props.stripeBypass && (
        <p className="rounded-lg border border-line bg-bg-card px-4 py-3 text-sm text-muted">
          <span className="mr-2 rounded border border-line px-1.5 py-0.5 font-mono text-[11px] uppercase text-ink">
            Dev bypass
          </span>
          Stripe is unset, so this server is treated as paid regardless of the stored plan (
          {props.storedPlan}).
        </p>
      )}

      <section className="rounded-xl border border-line bg-bg-card">
        <header className="border-b border-line px-4 py-3">
          <h2 className="text-sm font-medium">Watched channels</h2>
          <p className="mt-1 text-xs text-muted">
            Text channels and forum/media channels. Threads inherit the parent. Free plan: 1
            channel.
          </p>
        </header>
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-2 font-medium">Watch</th>
              <th className="px-4 py-2 font-medium">Channel</th>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">SLA (minutes)</th>
            </tr>
          </thead>
          <tbody>
            {props.channels.map((channel) => (
              <tr key={channel.id} className="border-t border-line">
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    name={`watched:${channel.id}`}
                    defaultChecked={channel.watched}
                    className="h-4 w-4 accent-accent"
                  />
                </td>
                <td className="px-4 py-3 font-mono text-xs">#{channel.name}</td>
                <td className="px-4 py-3 text-muted">{channelTypeLabel(channel.type)}</td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    min={5}
                    max={1440}
                    name={`sla:${channel.id}`}
                    defaultValue={channel.slaMinutes}
                    className="w-24 rounded-md border border-line bg-bg-elev px-2 py-1 font-mono text-sm"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-bg-card p-4">
          <h2 className="text-sm font-medium">Staff roles</h2>
          <p className="mt-1 text-xs text-muted">
            First replies from these roles count as staff. Administrator and Manage Server also
            count.
          </p>
          <ul className="mt-3 space-y-2">
            {props.cachedRoles.length === 0 ? (
              <li className="text-sm text-muted">No roles cached yet.</li>
            ) : (
              props.cachedRoles.map((role) => (
                <li key={role.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="staffRoleId"
                    value={role.id}
                    defaultChecked={props.staffRoleIds.includes(role.id)}
                    className="accent-accent"
                  />
                  {role.name}
                </li>
              ))
            )}
          </ul>
        </div>
        <div className="rounded-xl border border-line bg-bg-card p-4">
          <h2 className="text-sm font-medium">SLA alert channel</h2>
          <p className="mt-1 text-xs text-muted">
            Paid only. Coverage posts once when a question misses the channel SLA.
          </p>
          <select
            name="alertChannelId"
            defaultValue={props.alertChannelId ?? ""}
            className="mt-3 w-full rounded-md border border-line bg-bg-elev px-2 py-2 text-sm"
          >
            <option value="">No alerts</option>
            {props.channels.map((channel) => (
              <option key={channel.id} value={channel.id}>
                #{channel.name}
              </option>
            ))}
          </select>
          {props.plan === "free" && !props.stripeBypass && (
            <p className="mt-2 text-xs text-muted">Alerts are disabled on the free plan.</p>
          )}
        </div>
      </section>

      {state.error && (
        <p className="rounded-lg border border-danger/40 px-4 py-3 text-sm text-danger">{state.error}</p>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-ink">
          Save settings
        </button>
        {!props.isDemo && props.discordEnabled && (
          <button
            type="button"
            className="rounded-md border border-line px-4 py-2 text-sm"
            onClick={() => {
              void refreshDiscord(props.guildId);
            }}
          >
            Refresh channels from Discord
          </button>
        )}
        {props.stripeEnabled && !props.isDemo && props.plan === "free" && (
          <button
            type="submit"
            formAction="/api/stripe/checkout"
            formMethod="post"
            className="rounded-md border border-line px-4 py-2 text-sm"
          >
            Upgrade $29/mo
          </button>
        )}
      </div>
    </form>
  );
}
