import { formatAge, formatDuration, formatPercent } from "@/lib/format";
import { channelTypeLabel } from "@/lib/discord/channels";
import type { summarizeGuild } from "@/lib/metrics";

type Summary = ReturnType<typeof summarizeGuild>;

export function DashboardView(props: {
  guildName: string;
  plan: "free" | "paid";
  historyDays: number;
  isSample: boolean;
  stripeBypass: boolean;
  summary: Summary;
  now?: Date;
}) {
  const now = props.now ?? new Date();
  const { summary } = props;
  return (
    <div className="space-y-8">
      {(props.isSample || props.stripeBypass) && (
        <div className="space-y-2">
          {props.isSample && (
            <div className="rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
              <span className="mr-2 rounded bg-accent px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-accent-ink">
                Sample
              </span>
              Seed data for a fictional developer Discord. Not live measurements.
            </div>
          )}
          {props.stripeBypass && (
            <div className="rounded-lg border border-line bg-bg-card px-4 py-3 text-sm text-muted">
              <span className="mr-2 rounded border border-line px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-wide text-ink">
                Dev bypass
              </span>
              Stripe env vars are unset. This environment is treated as paid: unlimited channels,
              90-day history, alerts on.
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted">Server</p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight">{props.guildName}</h1>
        </div>
        <p className="font-mono text-xs text-muted">
          {props.plan === "paid" ? "Paid" : "Free"} · {props.historyDays}-day history
        </p>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          label="Answer coverage"
          value={summary.coverage == null ? "—" : formatPercent(summary.coverage)}
          hint="Questions that got any reply"
        />
        <Kpi
          label="Median first response"
          value={summary.medianMs == null ? "—" : formatDuration(summary.medianMs)}
          hint="Among questions that were answered"
        />
        <Kpi
          label="p90 first response"
          value={summary.p90Ms == null ? "—" : formatDuration(summary.p90Ms)}
          hint="Slow tail"
        />
        <Kpi
          label="Unanswered"
          value={String(summary.unanswered.length)}
          hint={`${summary.questionCount} questions in window`}
          danger={summary.unanswered.length > 0}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-line bg-bg-card">
          <header className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-medium">Unanswered queue</h2>
            <span className="font-mono text-xs text-muted">{summary.unanswered.length}</span>
          </header>
          {summary.unanswered.length === 0 ? (
            <p className="px-4 py-8 text-sm text-muted">Nothing sitting unanswered in this window.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-2 font-medium">Channel</th>
                    <th className="px-4 py-2 font-medium">Author</th>
                    <th className="px-4 py-2 font-medium">Age</th>
                    <th className="px-4 py-2 font-medium">Question</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.unanswered.map((row) => (
                    <tr key={`${row.channelId}-${row.jumpUrl}`} className="border-t border-line">
                      <td className="px-4 py-3 font-mono text-xs">#{row.channelName}</td>
                      <td className="px-4 py-3">{row.authorName}</td>
                      <td className="px-4 py-3 font-mono text-xs text-danger">
                        {formatAge(row.askedAt, now)}
                      </td>
                      <td className="px-4 py-3">
                        <a
                          href={row.jumpUrl}
                          className="text-ink underline decoration-line underline-offset-4 hover:decoration-accent"
                          target="_blank"
                          rel="noreferrer"
                        >
                          {row.content}
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-line bg-bg-card p-4">
            <h2 className="text-sm font-medium">Peer vs staff</h2>
            <p className="mt-1 text-xs text-muted">Who posted the first response</p>
            <PeerStaffBar split={summary.split} />
          </div>
          <div className="rounded-xl border border-line bg-bg-card p-4">
            <h2 className="text-sm font-medium">Top responders</h2>
            <ul className="mt-3 space-y-2">
              {summary.responders.length === 0 ? (
                <li className="text-sm text-muted">No replies yet.</li>
              ) : (
                summary.responders.map((person) => (
                  <li key={person.userId} className="flex items-center justify-between text-sm">
                    <span>
                      {person.username}
                      <span
                        className={`ml-2 font-mono text-[10px] uppercase ${
                          person.kind === "staff" ? "text-staff" : "text-peer"
                        }`}
                      >
                        {person.kind}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-muted">{person.replyCount}</span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-line bg-bg-card">
        <header className="border-b border-line px-4 py-3">
          <h2 className="text-sm font-medium">Per-channel SLA</h2>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Channel</th>
                <th className="px-4 py-2 font-medium">Type</th>
                <th className="px-4 py-2 font-medium">SLA</th>
                <th className="px-4 py-2 font-medium">Coverage</th>
                <th className="px-4 py-2 font-medium">Median</th>
                <th className="px-4 py-2 font-medium">p90</th>
                <th className="px-4 py-2 font-medium">Open</th>
              </tr>
            </thead>
            <tbody>
              {summary.channels.map((channel) => (
                <tr key={channel.id} className="border-t border-line">
                  <td className="px-4 py-3 font-mono text-xs">#{channel.name}</td>
                  <td className="px-4 py-3 text-muted">{channelTypeLabel(channel.type)}</td>
                  <td className="px-4 py-3 font-mono text-xs">{channel.slaMinutes}m</td>
                  <td className="px-4 py-3">
                    {channel.coverage == null ? "—" : formatPercent(channel.coverage)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {channel.medianMs == null ? "—" : formatDuration(channel.medianMs)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {channel.p90Ms == null ? "—" : formatDuration(channel.p90Ms)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{channel.unanswered}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Kpi(props: { label: string; value: string; hint: string; danger?: boolean }) {
  return (
    <div className="rounded-xl border border-line bg-bg-card p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-muted">{props.label}</p>
      <p className={`mt-2 text-3xl font-medium tracking-tight ${props.danger ? "text-danger" : ""}`}>
        {props.value}
      </p>
      <p className="mt-1 text-xs text-muted">{props.hint}</p>
    </div>
  );
}

function PeerStaffBar(props: { split: { peer: number; staff: number; unanswered: number } }) {
  const total = props.split.peer + props.split.staff + props.split.unanswered;
  const pct = (n: number) => (total === 0 ? 0 : (n / total) * 100);
  return (
    <div className="mt-4 space-y-3">
      <div className="flex h-2 overflow-hidden rounded-full bg-bg">
        <span className="bg-peer" style={{ width: `${pct(props.split.peer)}%` }} />
        <span className="bg-staff" style={{ width: `${pct(props.split.staff)}%` }} />
        <span className="bg-danger" style={{ width: `${pct(props.split.unanswered)}%` }} />
      </div>
      <ul className="space-y-1 font-mono text-xs text-muted">
        <li className="flex justify-between">
          <span className="text-peer">Peer</span>
          <span>{props.split.peer}</span>
        </li>
        <li className="flex justify-between">
          <span className="text-staff">Staff</span>
          <span>{props.split.staff}</span>
        </li>
        <li className="flex justify-between">
          <span className="text-danger">Unanswered</span>
          <span>{props.split.unanswered}</span>
        </li>
      </ul>
    </div>
  );
}
