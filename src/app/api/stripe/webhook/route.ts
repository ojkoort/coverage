import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { getStripe } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 501 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const guildId = session.metadata?.guildId ?? session.client_reference_id;
    if (guildId) {
      await prisma.guild.update({
        where: { id: guildId },
        data: {
          plan: "paid",
          stripeCustomerId: typeof session.customer === "string" ? session.customer : undefined,
          stripeSubscriptionId:
            typeof session.subscription === "string" ? session.subscription : undefined,
          stripeStatus: "active",
        },
      });
    }
  }

  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const subscription = event.data.object;
    const guildId = subscription.metadata?.guildId;
    const active = subscription.status === "active" || subscription.status === "trialing";
    if (guildId) {
      await prisma.guild.update({
        where: { id: guildId },
        data: {
          plan: active && event.type !== "customer.subscription.deleted" ? "paid" : "free",
          stripeSubscriptionId: subscription.id,
          stripeStatus: subscription.status,
        },
      });
    }
  }

  return NextResponse.json({ received: true });
}
