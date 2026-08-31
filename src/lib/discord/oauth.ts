import { PermissionFlagsBits } from "discord-api-types/v10";

export const BOT_PERMISSIONS =
  PermissionFlagsBits.ViewChannel |
  PermissionFlagsBits.SendMessages |
  PermissionFlagsBits.EmbedLinks |
  PermissionFlagsBits.ReadMessageHistory |
  PermissionFlagsBits.SendMessagesInThreads |
  PermissionFlagsBits.AddReactions |
  PermissionFlagsBits.UseExternalEmojis;

export function discordOAuthUrl(input: {
  clientId: string;
  redirectUri: string;
  state: string;
  installBot: boolean;
}): string {
  const scopes = input.installBot
    ? "bot identify guilds applications.commands"
    : "identify guilds";
  const params = new URLSearchParams({
    client_id: input.clientId,
    response_type: "code",
    redirect_uri: input.redirectUri,
    scope: scopes,
    state: input.state,
    prompt: "consent",
  });
  if (input.installBot) {
    params.set("permissions", BOT_PERMISSIONS.toString());
  }
  return `https://discord.com/oauth2/authorize?${params.toString()}`;
}

export function appUrl(): string {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
