import type { ReactNode } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { PAID_PRICE_USD } from "@/lib/constants";
import { discordConfigured } from "@/lib/plan";
import { getSession } from "@/lib/session";

export default async function HomePage() {
  const session = await getSession();
  const discord = discordConfigured();

  return (
    <div className="flex min-h-full flex-col">
      <SiteHeader session={session} />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-16">
        <p className="text-xs uppercase tracking-[0.22em] text-muted">Discord · DevRel · Community</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-medium tracking-tight sm:text-6xl">
          See whether questions get answers.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-muted">
          Coverage watches the channels where people actually ask for help — including forum posts
          and threads — and reports first-response time, answer coverage, and who showed up. One
          job. Not a helpdesk, not tickets, not an auto-reply bot.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-accent-ink"
          >
            Open sample dashboard
          </Link>
          {discord ? (
            <Link
              href="/api/auth/discord?install=1"
              className="rounded-md border border-line px-4 py-2.5 text-sm"
            >
              Add to Discord
            </Link>
          ) : (
            <span className="rounded-md border border-line px-4 py-2.5 text-sm text-muted">
              Add Discord keys to enable install
            </span>
          )}
        </div>

        <aside className="mt-12 rounded-xl border border-line bg-bg-card p-4">
          <div className="mb-3 flex items-center gap-2 text-xs">
            <span className="rounded bg-accent px-1.5 py-0.5 font-mono font-semibold uppercase tracking-wide text-accent-ink">
              Sample
            </span>
            <span className="text-muted">Illustrative numbers, not a customer result</span>
          </div>
          <dl className="grid gap-4 sm:grid-cols-4">
            <SampleStat label="Answer coverage" value="78%" />
            <SampleStat label="Median first response" value="15m" />
            <SampleStat label="p90 first response" value="55m" />
            <SampleStat label="Unanswered" value="4" />
          </dl>
        </aside>

        <section className="mt-20 grid gap-10 md:grid-cols-3">
          <Step n="01" title="Install the bot">
            OAuth-install Coverage into the server. Enable the Message Content Intent in the Discord
            developer portal — Discord will not send question text without it.
          </Step>
          <Step n="02" title="Watch help surfaces">
            Pick text channels and forum channels. Set a per-channel SLA in minutes. Coverage
            treats question marks, interrogative openers, and new forum posts as questions.
          </Step>
          <Step n="03" title="Read the queue">
            Unanswered threads, median and p90 first-response, peer vs staff, top responders. Paid
            servers get a single alert in a staff channel when a question blows the SLA.
          </Step>
        </section>

        <section className="mt-20 border-t border-line pt-12">
          <h2 className="text-2xl font-medium tracking-tight">Pricing</h2>
          <p className="mt-2 max-w-xl text-muted">
            Billed per Discord server through Stripe Checkout. Cancel by ending the Stripe
            subscription.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-line p-6">
              <p className="text-sm text-muted">Free</p>
              <p className="mt-2 text-3xl font-medium">$0</p>
              <ul className="mt-4 space-y-2 text-sm text-muted">
                <li>1 watched channel</li>
                <li>7-day history</li>
                <li>Dashboard only — no SLA alerts</li>
              </ul>
            </div>
            <div className="rounded-xl border border-accent/50 bg-bg-card p-6">
              <p className="text-sm text-muted">Paid</p>
              <p className="mt-2 text-3xl font-medium">
                ${PAID_PRICE_USD}
                <span className="text-base font-normal text-muted"> / server / month</span>
              </p>
              <ul className="mt-4 space-y-2 text-sm text-muted">
                <li>Unlimited watched channels</li>
                <li>90-day history</li>
                <li>SLA alerts to a staff channel, once per question</li>
              </ul>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl justify-between px-4 py-6 text-sm text-muted">
          <span>Coverage</span>
          <span>Built by Omer Koort</span>
        </div>
      </footer>
    </div>
  );
}

function SampleStat(props: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-[0.16em] text-muted">{props.label}</dt>
      <dd className="mt-1 font-mono text-2xl">{props.value}</dd>
    </div>
  );
}

function Step(props: { n: string; title: string; children: ReactNode }) {
  return (
    <div>
      <p className="font-mono text-xs text-accent">{props.n}</p>
      <h2 className="mt-2 text-lg font-medium">{props.title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted">{props.children}</p>
    </div>
  );
}
