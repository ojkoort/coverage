import { FREE_CHANNEL_LIMIT, SOLVED_REACTION_NAMES, SOLVED_TAG_PATTERN } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { isForumLikeType, isThreadChannelType, jumpUrl } from "@/lib/discord/channels";
import { effectivePlan, historySince } from "@/lib/plan";
import { isLikelyQuestion, previewContent } from "@/lib/questions";
import { applyFirstResponse, isStaffResponder } from "@/lib/responses";

export type IngestMessage = {
  id: string;
  guildId: string;
  channelId: string;
  channelName: string;
  channelType: number;
  parentId: string | null;
  parentName: string | null;
  parentType: number | null;
  content: string;
  authorId: string;
  authorName: string;
  isBot: boolean;
  referencedMessageId: string | null;
  memberRoleIds: string[];
  memberPermissions: bigint | null;
  createdAt: Date;
};

function watchedParentId(msg: IngestMessage): { parentId: string; isForumPost: boolean; threadId: string | null } {
  if (isThreadChannelType(msg.channelType) && msg.parentId) {
    return {
      parentId: msg.parentId,
      isForumPost: Boolean(msg.parentType && isForumLikeType(msg.parentType)),
      threadId: msg.channelId,
    };
  }
  return { parentId: msg.channelId, isForumPost: false, threadId: null };
}

async function watchedChannel(guildId: string, channelId: string) {
  const channel = await prisma.channel.findUnique({ where: { id: channelId } });
  if (!channel || channel.guildId !== guildId || !channel.watched) return null;
  const guild = await prisma.guild.findUnique({ where: { id: guildId } });
  if (!guild) return null;
  const plan = effectivePlan(guild.plan);
  if (plan === "free") {
    const watched = await prisma.channel.findMany({
      where: { guildId, watched: true },
      orderBy: { position: "asc" },
    });
    if (watched[0]?.id !== channel.id) return null;
  }
  return { channel, guild };
}

export async function ingestMessage(msg: IngestMessage) {
  if (msg.isBot) return;
  const guild = await prisma.guild.findUnique({ where: { id: msg.guildId } });
  if (!guild) return;

  const location = watchedParentId(msg);
  const watched = await watchedChannel(msg.guildId, location.parentId);
  if (!watched) {
    await maybeRespondToExisting(msg, guild.staffRoleIds);
    return;
  }

  const isForumStarter = location.isForumPost && msg.id === msg.channelId;
  const likely = isLikelyQuestion({
    content: msg.content,
    isForumPost: isForumStarter,
  });

  if (likely) {
    await prisma.question.upsert({
      where: { guildId_messageId: { guildId: msg.guildId, messageId: msg.id } },
      create: {
        guildId: msg.guildId,
        channelId: watched.channel.id,
        threadId: location.threadId,
        messageId: msg.id,
        authorId: msg.authorId,
        authorName: msg.authorName,
        content: previewContent(msg.content || "(forum post)"),
        jumpUrl: jumpUrl(msg.guildId, location.threadId ?? msg.channelId, msg.id),
        askedAt: msg.createdAt,
      },
      update: {
        content: previewContent(msg.content || "(forum post)"),
        authorName: msg.authorName,
      },
    });
  }

  await maybeRespondToExisting(msg, guild.staffRoleIds);
}

async function maybeRespondToExisting(msg: IngestMessage, staffRoleIds: string[]) {
  const location = watchedParentId(msg);
  const or: { messageId?: string; threadId?: string }[] = [];
  if (msg.referencedMessageId) or.push({ messageId: msg.referencedMessageId });
  if (location.threadId) or.push({ threadId: location.threadId });
  if (or.length === 0) return;

  const candidates = await prisma.question.findMany({
    where: { guildId: msg.guildId, OR: or },
  });

  const kind = isStaffResponder({
    roleIds: msg.memberRoleIds,
    staffRoleIds,
    permissions: msg.memberPermissions,
  })
    ? "staff"
    : "peer";

  for (const question of candidates) {
    if (question.messageId === msg.id) continue;
    const recorded = applyFirstResponse(
      {
        askedAt: question.askedAt,
        authorId: question.authorId,
        firstResponseAt: question.firstResponseAt,
      },
      {
        at: msg.createdAt,
        responderId: msg.authorId,
        responderName: msg.authorName,
        kind,
      },
    );

    if (recorded) {
      await prisma.question.update({
        where: { id: question.id },
        data: recorded,
      });
    }

    if (msg.authorId !== question.authorId) {
      await prisma.responder.upsert({
        where: { guildId_userId: { guildId: msg.guildId, userId: msg.authorId } },
        create: {
          guildId: msg.guildId,
          userId: msg.authorId,
          username: msg.authorName,
          kind,
          replyCount: 1,
        },
        update: {
          username: msg.authorName,
          kind,
          replyCount: { increment: 1 },
        },
      });
    }
  }
}

export async function markResolved(input: {
  guildId: string;
  messageId?: string;
  threadId?: string;
  via: "forum_tag" | "reaction";
  at: Date;
}) {
  const question = await prisma.question.findFirst({
    where: {
      guildId: input.guildId,
      resolvedAt: null,
      OR: [
        input.messageId ? { messageId: input.messageId } : undefined,
        input.threadId ? { threadId: input.threadId } : undefined,
        input.threadId ? { messageId: input.threadId } : undefined,
      ].filter(Boolean) as object[],
    },
  });
  if (!question) return;
  await prisma.question.update({
    where: { id: question.id },
    data: { resolvedAt: input.at, resolvedVia: input.via },
  });
}

export function isSolvedReaction(name: string | null | undefined): boolean {
  if (!name) return false;
  return SOLVED_REACTION_NAMES.has(name);
}

export function hasSolvedTag(appliedTagIds: string[], availableTags: { id: string; name: string }[]): boolean {
  const solvedIds = new Set(
    availableTags.filter((tag) => SOLVED_TAG_PATTERN.test(tag.name)).map((tag) => tag.id),
  );
  return appliedTagIds.some((id) => solvedIds.has(id));
}

export async function ensureGuild(input: {
  id: string;
  name: string;
  iconHash?: string | null;
  ownerUserId?: string | null;
}) {
  return prisma.guild.upsert({
    where: { id: input.id },
    create: {
      id: input.id,
      name: input.name,
      iconHash: input.iconHash ?? null,
      ownerUserId: input.ownerUserId ?? null,
    },
    update: {
      name: input.name,
      iconHash: input.iconHash ?? null,
      ownerUserId: input.ownerUserId ?? null,
    },
  });
}

export async function historyCutoffForGuild(guildId: string) {
  const guild = await prisma.guild.findUnique({ where: { id: guildId } });
  if (!guild) return historySince("free");
  return historySince(effectivePlan(guild.plan));
}

export function freeChannelCap(): number {
  return FREE_CHANNEL_LIMIT;
}
