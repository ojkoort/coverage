import { NextResponse } from "next/server";
import { discordConfigured, stripeConfigured } from "@/lib/plan";

export async function GET() {
  return NextResponse.json({
    ok: true,
    discord: discordConfigured(),
    stripe: stripeConfigured(),
  });
}
