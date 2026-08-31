import { NextRequest, NextResponse } from "next/server";
import { discordOAuthUrl, appUrl } from "@/lib/discord/oauth";
import { discordConfigured } from "@/lib/plan";
import { setOAuthState } from "@/lib/session";

export async function GET(req: NextRequest) {
  if (!discordConfigured() || !process.env.DISCORD_CLIENT_ID) {
    return NextResponse.redirect(new URL("/dashboard?notice=discord-unconfigured", appUrl()));
  }
  const install = req.nextUrl.searchParams.get("install") !== "0";
  const state = crypto.randomUUID();
  await setOAuthState(state);
  const url = discordOAuthUrl({
    clientId: process.env.DISCORD_CLIENT_ID,
    redirectUri: `${appUrl()}/api/auth/discord/callback`,
    state,
    installBot: install,
  });
  return NextResponse.redirect(url);
}
