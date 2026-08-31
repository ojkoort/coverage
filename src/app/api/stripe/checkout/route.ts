import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { canAccessGuild } from "@/lib/data/dashboard";
import { appUrl } from "@/lib/discord/oauth";
import { stripeConfigured } from "@/lib/plan";
import { getSession } from "@/lib/session";
import { getStripe } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  if (!stripeConfigured()) {
    return NextResponse.json(
      { error: "Stripe is unset. Billing is bypassed in this environment." },
      { status: 400 },
    );
  }
  const session = await getSession();
  if (!session) {
    return NextResponse.redirect(new URL("/api/auth/discord?install=0", appUrl()));
  }
  const form = await req.formData();
  const guildId = String(form.get("guildId") ?? "");
  if (!canAccessGuild(session, guildId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const guild = await prisma.guild.findUnique({ where: { id: guildId } });
  if (!guild || guild.isDemo) {
    return NextResponse.json({ error: "Cannot bill the sample guild." }, { status: 400 });
  }

  const stripe = getStripe();
  const price = process.env.STRIPE_PRICE_ID;
  if (!stripe || !price) {
    return NextResponse.json({ error: "Stripe is not configured." }, { status: 400 });
  }

  const checkout = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: 1 }],
    success_url: `${appUrl()}/dashboard?guild=${guildId}&checkout=success`,
    cancel_url: `${appUrl()}/dashboard?guild=${guildId}&checkout=cancel`,
    client_reference_id: guildId,
    metadata: { guildId },
    subscription_data: { metadata: { guildId } },
    customer: guild.stripeCustomerId ?? undefined,
  });

  if (!checkout.url) {
    return NextResponse.json({ error: "Stripe did not return a checkout URL." }, { status: 500 });
  }
  return NextResponse.redirect(checkout.url, { status: 303 });
}
