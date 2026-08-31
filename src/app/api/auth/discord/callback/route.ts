import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/discord/oauth";
import { ensureGuild } from "@/lib/discord/ingest";
import { syncGuildFromApi } from "@/lib/discord/sync";
import { consumeOAuthState, createSession } from "@/lib/session";

type TokenResponse = {
  access_token: string;
  guild?: { id: string; name: string; icon: string | null; owner_id?: string };
};

type DiscordUser = { id: string; username: string; avatar: string | null };
type DiscordGuild = { id: string; name: string; owner: boolean; permissions: string };

function canManageGuild(guild: DiscordGuild): boolean {
  if (guild.owner) return true;
  const permissions = BigInt(guild.permissions);
  const administrator = BigInt(1) << BigInt(3);
  const manageGuild = BigInt(1) << BigInt(5);
  return (permissions & administrator) === administrator || (permissions & manageGuild) === manageGuild;
}

export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = await consumeOAuthState();
  if (!code || !state || !expected || state !== expected) {
    return NextResponse.redirect(new URL("/?error=oauth", appUrl()));
  }

  const body = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID ?? "",
    client_secret: process.env.DISCORD_CLIENT_SECRET ?? "",
    grant_type: "authorization_code",
    code,
    redirect_uri: `${appUrl()}/api/auth/discord/callback`,
  });

  const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!tokenRes.ok) {
    return NextResponse.redirect(new URL("/?error=token", appUrl()));
  }
  const token = (await tokenRes.json()) as TokenResponse;

  const userRes = await fetch("https://discord.com/api/users/@me", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  if (!userRes.ok) {
    return NextResponse.redirect(new URL("/?error=user", appUrl()));
  }
  const user = (await userRes.json()) as DiscordUser;

  const guildsRes = await fetch("https://discord.com/api/users/@me/guilds", {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  const guilds = guildsRes.ok ? ((await guildsRes.json()) as DiscordGuild[]) : [];
  const manageable = guilds.filter(canManageGuild).map((g) => g.id);

  if (token.guild) {
    await ensureGuild({
      id: token.guild.id,
      name: token.guild.name,
      iconHash: token.guild.icon,
      ownerUserId: token.guild.owner_id ?? user.id,
    });
    try {
      await syncGuildFromApi(token.guild.id);
    } catch (error) {
      console.error("[coverage] guild sync after install failed", error);
    }
    if (!manageable.includes(token.guild.id)) manageable.push(token.guild.id);
  }

  await prisma.user.upsert({
    where: { id: user.id },
    create: { id: user.id, username: user.username, avatar: user.avatar },
    update: { username: user.username, avatar: user.avatar },
  });

  await createSession({
    id: user.id,
    username: user.username,
    avatar: user.avatar,
    guildIds: manageable,
  });

  const dest = token.guild
    ? `/dashboard?guild=${token.guild.id}`
    : "/dashboard";
  return NextResponse.redirect(new URL(dest, appUrl()));
}
