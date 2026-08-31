import { FREE_HISTORY_DAYS, PAID_HISTORY_DAYS } from "@/lib/constants";

export type Plan = "free" | "paid";

export function historySince(plan: Plan, now = new Date()): Date {
  const days = plan === "paid" ? PAID_HISTORY_DAYS : FREE_HISTORY_DAYS;
  return new Date(now.getTime() - days * 86_400_000);
}

export function stripeConfigured(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      process.env.STRIPE_PRICE_ID &&
      process.env.STRIPE_WEBHOOK_SECRET,
  );
}

export function discordConfigured(): boolean {
  return Boolean(
    process.env.DISCORD_CLIENT_ID &&
      process.env.DISCORD_CLIENT_SECRET &&
      process.env.DISCORD_BOT_TOKEN &&
      process.env.DISCORD_PUBLIC_KEY,
  );
}

export function effectivePlan(storedPlan: string): Plan {
  if (!stripeConfigured()) return "paid";
  return storedPlan === "paid" ? "paid" : "free";
}

export function alertsEnabledForPlan(plan: Plan): boolean {
  return plan === "paid";
}
