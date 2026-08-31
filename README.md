# Coverage

Working name for a Discord first-response dashboard. One job: show a community whether questions actually get answered, and how fast.

Built for DevRel and community managers. Not a helpdesk, not tickets, not an AI auto-reply bot, not a Slack app.

First-response = the first reply from someone other than the asker. Peer vs staff is decided from guild roles (plus Administrator / Manage Server). Optional resolution: a forum tag named `solved` / `resolved` / `answered`, or a ✅ reaction.

## Local run

Requires Node 22+ and Postgres.

```bash
cp .env.example .env
# set DATABASE_URL and SESSION_SECRET
```

Postgres via Docker:

```bash
docker compose up -d
```

Or any Postgres reachable at `DATABASE_URL`.

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The dashboard uses seed data and works with Discord unconfigured.

Useful scripts:

| Script | What it does |
| --- | --- |
| `npm run dev` | Next.js + Discord gateway (if `DISCORD_BOT_TOKEN` is set) |
| `npm run db:seed` | Reloads the sample guild (`Acme Engineers (sample)`) |
| `npm test` | Question detection, first-response latency, alert dedup |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build && npm start` | Production server |

Deploy as one Node app (`next start`). Point `APP_URL` at the public origin. Run `npx prisma db push` (or `npm run db:migrate` after you add migrations) before the first boot.

## Environment

| Variable | Required for | Notes |
| --- | --- | --- |
| `DATABASE_URL` | App | Postgres connection string |
| `APP_URL` | OAuth + Stripe redirects | No trailing slash. Example: `http://localhost:3000` |
| `SESSION_SECRET` | Login cookies | Long random string |
| `DISCORD_CLIENT_ID` | Bot install + login | Discord application ID |
| `DISCORD_CLIENT_SECRET` | OAuth token exchange | |
| `DISCORD_BOT_TOKEN` | Gateway ingest + alerts | |
| `DISCORD_PUBLIC_KEY` | Interactions endpoint | Verify `/api/interactions` |
| `STRIPE_SECRET_KEY` | Billing | Leave unset for the labeled local bypass |
| `STRIPE_PRICE_ID` | Checkout | Recurring price, $29/month |
| `STRIPE_WEBHOOK_SECRET` | Plan upgrades | Endpoint `/api/stripe/webhook` |

No secrets belong in the repo. `.env` is gitignored.

### Stripe unset (dev bypass)

If any of `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, or `STRIPE_WEBHOOK_SECRET` is missing, Coverage **does not pretend to charge anyone**. The dashboard shows a **Dev bypass** banner and treats the server as paid (unlimited channels, 90-day history, alerts). That is for local development only.

## Discord application

1. Create an application at [Discord Developer Portal](https://discord.com/developers/applications).
2. **Bot** tab: create a bot, copy the token into `DISCORD_BOT_TOKEN`.
3. Enable these Privileged Gateway Intents:
   - **Message Content Intent** (required). Without it, Discord sends empty `content` on other people's messages, so Coverage cannot detect questions in text channels. For apps in 100+ servers this intent needs Discord verification; under that, toggle it on in the portal.
   - Server Members Intent is **not** required. Staff detection uses roles on the message's member payload plus Administrator / Manage Server.
4. Also enable the non-privileged intents the bot requests: **Server Members is off**; **Presence is off**. The gateway uses Guilds, Guild Messages, Message Content, and Guild Message Reactions.
5. **OAuth2 → General**: add redirect `{APP_URL}/api/auth/discord/callback`.
6. **Interactions Endpoint URL** (optional but recommended): `{APP_URL}/api/interactions`. Coverage also registers a `/coverage` slash command over the gateway.
7. Copy Client ID, Client Secret, and Public Key into env.

Install URL is built by the app (`Add to Discord`). Scopes: `bot identify guilds applications.commands`. Permissions requested: View Channel, Send Messages, Embed Links, Read Message History, Send Messages in Threads, Add Reactions, Use External Emojis. Do not grant Administrator.

After install, open **Settings** and watch the help channels. Coverage does not backfill history (avoids REST stampedes). It starts from messages and threads created after the bot is in the server.

### What Coverage watches

- Selected **text** (and announcement) channels: messages that contain `?` or start with an interrogative (`how`, `what`, `why`, `can`, …).
- Selected **forum / media** channels: every new post is a question (that is where real questions live). Follow-up messages in the thread are responses.
- Threads under a watched parent: a reply in the thread, or an explicit Discord reply to the question message, can be the first response. Sequential chatter in a busy channel is not treated as an answer unless it is a reply or in the question's thread.

Bots are ignored as askers and as responders.

### Forum solved + ✅

- If a forum tag named `solved`, `resolved`, or `answered` is applied, the question is marked resolved.
- A ✅ / ☑️ reaction on the question (or its thread starter) also marks resolved. Resolution is optional metadata; coverage still keys off first response.

### Rate limits (do not fight Discord)

Discord's global bot cap is **50 REST requests/second**, plus per-route buckets. Coverage uses the **gateway** for messages, threads, and reactions instead of polling history. discord.js respects `X-RateLimit-*` / `Retry-After` on REST (channel sync after install, SLA alert posts). Do not add a history backfill. Invalid 401/403/429 bursts can Cloudflare-ban an IP (10k invalid requests / 10 minutes).

Forum posts are threads (`GUILD_FORUM` type 15). Messages cannot be sent in the forum parent; Coverage posts SLA alerts to a normal text channel you configure.

## Stripe price

1. Create a [Stripe](https://dashboard.stripe.com) product, e.g. `Coverage`.
2. Add a **recurring** price: **$29 / month**, per Discord server (quantity 1).
3. Copy the price id (`price_…`) into `STRIPE_PRICE_ID`.
4. Webhook endpoint: `{APP_URL}/api/stripe/webhook` for `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`.

Checkout is $29/guild/month. Free: 1 watched channel, 7-day history, no alerts. Paid: unlimited channels, 90-day history, SLA alerts.

## Seed script

`npm run db:seed` wipes and reloads guild id `seed-guild` (`Acme Engineers (sample)`). The dashboard labels this **Sample**. It is not live Discord data.

## Product owner

Omer Koort.
