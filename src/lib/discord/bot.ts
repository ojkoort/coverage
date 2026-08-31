import {
  ChannelType,
  Client,
  Events,
  GatewayIntentBits,
  Partials,
  REST,
  Routes,
  type Guild,
  type Message,
  type ThreadChannel,
} from "discord.js";
import { SLA_SCAN_INTERVAL_MS } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { isForumLikeType, isWatchableType, storeChannelType } from "@/lib/discord/channels";
import {
  ensureGuild,
  hasSolvedTag,
  ingestMessage,
  isSolvedReaction,
  markResolved,
  type IngestMessage,
} from "@/lib/discord/ingest";
import { scanSlaBreaches } from "@/lib/discord/sla";

const globalForBot = globalThis as unknown as {
  coverageBot?: Client;
  coverageSlaTimer?: ReturnType<typeof setInterval>;
};

function intents() {
  return [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
  ];
}

export async function startBot() {
  const token = process.env.DISCORD_BOT_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID;
  if (!token) {
    console.info("[coverage] DISCORD_BOT_TOKEN unset — gateway disabled. Seed dashboard still works.");
    return;
  }
  if (globalForBot.coverageBot) return;

  const client = new Client({
    intents: intents(),
    partials: [Partials.Message, Partials.Channel, Partials.Reaction],
  });

  client.once(Events.ClientReady, async (ready) => {
    console.info(`[coverage] Discord gateway ready as ${ready.user.tag}`);
    if (clientId) {
      try {
        const rest = new REST({ version: "10" }).setToken(token);
        await rest.put(Routes.applicationCommands(clientId), {
          body: [
            {
              name: "coverage",
              description: "Show unanswered question count for this server",
            },
          ],
        });
      } catch (error) {
        console.error("[coverage] failed to register slash commands", error);
      }
    }
    if (!globalForBot.coverageSlaTimer) {
      globalForBot.coverageSlaTimer = setInterval(() => {
        scanSlaBreaches(client).catch((error) => {
          console.error("[coverage] SLA scan failed", error);
        });
      }, SLA_SCAN_INTERVAL_MS);
      scanSlaBreaches(client).catch(() => undefined);
    }
  });

  client.on(Events.GuildCreate, async (guild) => {
    await rememberGuild(guild);
    await syncGuildChannels(guild);
  });

  client.on(Events.MessageCreate, async (message) => {
    try {
      const payload = await toIngestMessage(message);
      if (payload) await ingestMessage(payload);
    } catch (error) {
      console.error("[coverage] message ingest failed", error);
    }
  });

  client.on(Events.ThreadCreate, async (thread) => {
    try {
      await rememberThreadParent(thread);
      if (thread.parent && isForumLikeType(thread.parent.type)) {
        const starter = await thread.fetchStarterMessage().catch(() => null);
        const author = starter?.author ?? thread.ownerId;
        if (!author) return;
        await ingestMessage({
          id: starter?.id ?? thread.id,
          guildId: thread.guildId,
          channelId: thread.id,
          channelName: thread.name,
          channelType: thread.type,
          parentId: thread.parentId,
          parentName: thread.parent?.name ?? null,
          parentType: thread.parent?.type ?? null,
          content: starter?.content ?? thread.name,
          authorId: starter?.author.id ?? String(author),
          authorName: starter?.author.username ?? "unknown",
          isBot: starter?.author.bot ?? false,
          referencedMessageId: null,
          memberRoleIds: starter?.member?.roles.cache.map((role) => role.id) ?? [],
          memberPermissions: starter?.member?.permissions.bitfield ?? null,
          createdAt: starter?.createdAt ?? thread.createdAt ?? new Date(),
        });
      }
    } catch (error) {
      console.error("[coverage] thread create failed", error);
    }
  });

  client.on(Events.ThreadUpdate, async (_oldThread, thread) => {
    try {
      const parent = thread.parent;
      if (!parent || !isForumLikeType(parent.type)) return;
      if (!("availableTags" in parent)) return;
      const available = parent.availableTags.map((tag: { id: string; name: string }) => ({
        id: tag.id,
        name: tag.name,
      }));
      if (hasSolvedTag(thread.appliedTags, available)) {
        await markResolved({
          guildId: thread.guildId,
          threadId: thread.id,
          via: "forum_tag",
          at: new Date(),
        });
      }
    } catch (error) {
      console.error("[coverage] thread update failed", error);
    }
  });

  client.on(Events.MessageReactionAdd, async (reaction, user) => {
    try {
      if (user.bot) return;
      const emojiName = reaction.emoji.name;
      if (!isSolvedReaction(emojiName)) return;
      const message = reaction.message.partial ? await reaction.message.fetch() : reaction.message;
      if (!message.guildId) return;
      await markResolved({
        guildId: message.guildId,
        messageId: message.id,
        threadId: message.channel.isThread() ? message.channel.id : undefined,
        via: "reaction",
        at: new Date(),
      });
    } catch (error) {
      console.error("[coverage] reaction ingest failed", error);
    }
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    if (interaction.commandName !== "coverage") return;
    if (!interaction.guildId) {
      await interaction.reply({ content: "Run this in a server.", ephemeral: true });
      return;
    }
    const unanswered = await prisma.question.count({
      where: { guildId: interaction.guildId, firstResponseAt: null },
    });
    await interaction.reply({
      content: `${unanswered} unanswered question${unanswered === 1 ? "" : "s"} in the Coverage queue.`,
      ephemeral: true,
    });
  });

  globalForBot.coverageBot = client;
  await client.login(token);
}

async function rememberGuild(guild: Guild) {
  await ensureGuild({
    id: guild.id,
    name: guild.name,
    iconHash: guild.icon,
    ownerUserId: guild.ownerId,
  });
}

async function rememberThreadParent(thread: ThreadChannel) {
  if (!thread.parent || !isWatchableType(thread.parent.type)) return;
  await prisma.channel.upsert({
    where: { id: thread.parent.id },
    create: {
      id: thread.parent.id,
      guildId: thread.guildId,
      name: thread.parent.name,
      type: storeChannelType(thread.parent.type),
      watched: false,
    },
    update: {
      name: thread.parent.name,
      type: storeChannelType(thread.parent.type),
    },
  });
}

export async function syncGuildChannels(guild: Guild) {
  await rememberGuild(guild);
  const channels = await guild.channels.fetch();
  let position = 0;
  for (const channel of channels.values()) {
    if (!channel || !isWatchableType(channel.type)) continue;
    await prisma.channel.upsert({
      where: { id: channel.id },
      create: {
        id: channel.id,
        guildId: guild.id,
        name: channel.name,
        type: storeChannelType(channel.type),
        watched: false,
        position,
      },
      update: {
        name: channel.name,
        type: storeChannelType(channel.type),
        position,
      },
    });
    position += 1;
  }

  const roles = guild.roles.cache.map((role) => ({ id: role.id, name: role.name }));
  await prisma.guild.update({
    where: { id: guild.id },
    data: { cachedRoles: roles },
  });
}

async function toIngestMessage(message: Message): Promise<IngestMessage | null> {
  if (!message.guildId || message.system) return null;
  const channel = message.channel;
  const parent = channel.isThread() ? channel.parent : null;
  return {
    id: message.id,
    guildId: message.guildId,
    channelId: channel.id,
    channelName: "name" in channel && channel.name ? channel.name : "unknown",
    channelType: channel.type,
    parentId: channel.isThread() ? channel.parentId : null,
    parentName: parent && "name" in parent ? parent.name : null,
    parentType: parent?.type ?? null,
    content: message.content,
    authorId: message.author.id,
    authorName: message.author.username,
    isBot: message.author.bot,
    referencedMessageId: message.reference?.messageId ?? null,
    memberRoleIds: message.member?.roles.cache.map((role) => role.id) ?? [],
    memberPermissions: message.member?.permissions.bitfield ?? null,
    createdAt: message.createdAt,
  };
}

export function getBot(): Client | undefined {
  return globalForBot.coverageBot;
}

export { ChannelType };
