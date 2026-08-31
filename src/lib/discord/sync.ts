import { REST } from "@discordjs/rest";
import { Routes, type APIChannel, type APIGuild, type APIRole } from "discord-api-types/v10";
import { prisma } from "@/lib/db";
import { isWatchableType, storeChannelType } from "@/lib/discord/channels";

function rest() {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return null;
  return new REST({ version: "10" }).setToken(token);
}

export async function syncGuildFromApi(guildId: string) {
  const client = rest();
  if (!client) return;
  const guild = (await client.get(Routes.guild(guildId))) as APIGuild;
  await prisma.guild.upsert({
    where: { id: guild.id },
    create: {
      id: guild.id,
      name: guild.name,
      iconHash: guild.icon,
      ownerUserId: guild.owner_id,
    },
    update: {
      name: guild.name,
      iconHash: guild.icon,
      ownerUserId: guild.owner_id,
    },
  });

  const channels = (await client.get(Routes.guildChannels(guildId))) as APIChannel[];
  let position = 0;
  for (const channel of channels) {
    if (!isWatchableType(channel.type)) continue;
    const name = "name" in channel && channel.name ? channel.name : "unknown";
    await prisma.channel.upsert({
      where: { id: channel.id },
      create: {
        id: channel.id,
        guildId,
        name,
        type: storeChannelType(channel.type),
        watched: false,
        position,
      },
      update: {
        name,
        type: storeChannelType(channel.type),
        position,
      },
    });
    position += 1;
  }

  const roles = (await client.get(Routes.guildRoles(guildId))) as APIRole[];
  await prisma.guild.update({
    where: { id: guildId },
    data: { cachedRoles: roles.map((role) => ({ id: role.id, name: role.name })) },
  });
}
