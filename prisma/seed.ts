import { PrismaClient } from "@prisma/client";
import { DEMO_GUILD_ID } from "../src/lib/constants";

const prisma = new PrismaClient();

function ago(hours: number) {
  return new Date(Date.now() - hours * 3_600_000);
}

async function main() {
  await prisma.question.deleteMany({ where: { guildId: DEMO_GUILD_ID } });
  await prisma.responder.deleteMany({ where: { guildId: DEMO_GUILD_ID } });
  await prisma.channel.deleteMany({ where: { guildId: DEMO_GUILD_ID } });
  await prisma.guild.deleteMany({ where: { id: DEMO_GUILD_ID } });

  await prisma.guild.create({
    data: {
      id: DEMO_GUILD_ID,
      name: "Acme Engineers (sample)",
      isDemo: true,
      plan: "free",
      staffRoleIds: ["seed-role-staff", "seed-role-mod"],
      alertChannelId: "seed-staff-alerts",
      cachedRoles: [
        { id: "seed-role-staff", name: "Staff" },
        { id: "seed-role-mod", name: "Moderator" },
        { id: "seed-role-member", name: "Member" },
      ],
    },
  });

  const help = await prisma.channel.create({
    data: {
      id: "seed-help",
      guildId: DEMO_GUILD_ID,
      name: "help",
      type: "text",
      slaMinutes: 60,
      watched: true,
      position: 0,
    },
  });
  const ts = await prisma.channel.create({
    data: {
      id: "seed-typescript",
      guildId: DEMO_GUILD_ID,
      name: "typescript",
      type: "text",
      slaMinutes: 30,
      watched: true,
      position: 1,
    },
  });
  const forum = await prisma.channel.create({
    data: {
      id: "seed-help-forum",
      guildId: DEMO_GUILD_ID,
      name: "help-forum",
      type: "forum",
      slaMinutes: 45,
      watched: true,
      position: 2,
    },
  });
  await prisma.channel.create({
    data: {
      id: "seed-staff-alerts",
      guildId: DEMO_GUILD_ID,
      name: "staff-alerts",
      type: "text",
      slaMinutes: 60,
      watched: false,
      position: 3,
    },
  });

  type SeedQ = {
    channelId: string;
    threadId?: string;
    messageId: string;
    authorId: string;
    authorName: string;
    content: string;
    hoursAgo: number;
    responseMin?: number;
    responder?: { id: string; name: string; kind: "peer" | "staff" };
    resolved?: "forum_tag" | "reaction";
    alerted?: boolean;
  };

  const questions: SeedQ[] = [
    {
      channelId: help.id,
      messageId: "m1",
      authorId: "u-ada",
      authorName: "ada",
      content: "How do we rotate the staging API keys without downtime?",
      hoursAgo: 0.4,
    },
    {
      channelId: help.id,
      messageId: "m2",
      authorId: "u-lin",
      authorName: "lin",
      content: "Is the webhook retry window documented anywhere?",
      hoursAgo: 2.2,
    },
    {
      channelId: ts.id,
      messageId: "m3",
      authorId: "u-noah",
      authorName: "noah",
      content: "Why is `satisfies` failing on this mapped type?",
      hoursAgo: 5.5,
    },
    {
      channelId: forum.id,
      threadId: "t-sdk",
      messageId: "t-sdk",
      authorId: "u-rio",
      authorName: "rio",
      content: "SDK 4.1: upload endpoint returns 415 for multipart",
      hoursAgo: 26,
    },
    {
      channelId: help.id,
      messageId: "m4",
      authorId: "u-kai",
      authorName: "kai",
      content: "Can someone confirm if GOAWAY on HTTP/2 is expected under load?",
      hoursAgo: 1.1,
      responseMin: 18,
      responder: { id: "u-mira", name: "mira", kind: "peer" },
    },
    {
      channelId: help.id,
      messageId: "m5",
      authorId: "u-sam",
      authorName: "sam",
      content: "Where should preview env files live for the CLI?",
      hoursAgo: 3.4,
      responseMin: 7,
      responder: { id: "u-priya", name: "priya", kind: "staff" },
      resolved: "reaction",
    },
    {
      channelId: ts.id,
      messageId: "m6",
      authorId: "u-jules",
      authorName: "jules",
      content: "Does the public types package still export `ClientOptions`?",
      hoursAgo: 6.1,
      responseMin: 41,
      responder: { id: "u-kenji", name: "kenji", kind: "peer" },
    },
    {
      channelId: ts.id,
      messageId: "m7",
      authorId: "u-bee",
      authorName: "bee",
      content: "What is the supported Node range for the SDK now?",
      hoursAgo: 8,
      responseMin: 12,
      responder: { id: "u-priya", name: "priya", kind: "staff" },
    },
    {
      channelId: forum.id,
      threadId: "t-auth",
      messageId: "t-auth",
      authorId: "u-mel",
      authorName: "mel",
      content: "OAuth redirect fails only on Firefox private windows",
      hoursAgo: 9.5,
      responseMin: 55,
      responder: { id: "u-mira", name: "mira", kind: "peer" },
      resolved: "forum_tag",
    },
    {
      channelId: forum.id,
      threadId: "t-rate",
      messageId: "t-rate",
      authorId: "u-oz",
      authorName: "oz",
      content: "Hitting 429s on guild channel sync after install",
      hoursAgo: 14,
      responseMin: 22,
      responder: { id: "u-kenji", name: "kenji", kind: "peer" },
    },
    {
      channelId: help.id,
      messageId: "m8",
      authorId: "u-ira",
      authorName: "ira",
      content: "Anyone else seeing empty message content without Message Content Intent?",
      hoursAgo: 18,
      responseMin: 4,
      responder: { id: "u-priya", name: "priya", kind: "staff" },
    },
    {
      channelId: help.id,
      messageId: "m9",
      authorId: "u-dev",
      authorName: "devon",
      content: "How do forum starter messages share an ID with the thread?",
      hoursAgo: 20,
      responseMin: 33,
      responder: { id: "u-mira", name: "mira", kind: "peer" },
    },
    {
      channelId: ts.id,
      messageId: "m10",
      authorId: "u-val",
      authorName: "val",
      content: "Is there a helper for branded IDs or should we roll our own?",
      hoursAgo: 28,
      responseMin: 90,
      responder: { id: "u-ash", name: "ash", kind: "peer" },
    },
    {
      channelId: help.id,
      messageId: "m11",
      authorId: "u-nik",
      authorName: "nikhil",
      content: "Can the bot watch threads created after install, or only existing ones?",
      hoursAgo: 36,
      responseMin: 15,
      responder: { id: "u-priya", name: "priya", kind: "staff" },
    },
    {
      channelId: forum.id,
      threadId: "t-sla",
      messageId: "t-sla",
      authorId: "u-jo",
      authorName: "jo",
      content: "Per-channel SLA: minutes or business hours?",
      hoursAgo: 40,
      responseMin: 6,
      responder: { id: "u-kenji", name: "kenji", kind: "peer" },
      resolved: "forum_tag",
    },
    {
      channelId: help.id,
      messageId: "m12",
      authorId: "u-ada",
      authorName: "ada",
      content: "Does Coverage count bot replies as first response?",
      hoursAgo: 4.8,
      responseMin: 9,
      responder: { id: "u-ash", name: "ash", kind: "peer" },
    },
    {
      channelId: ts.id,
      messageId: "m13",
      authorId: "u-lin",
      authorName: "lin",
      content: "Should we generate the Prisma client in postinstall?",
      hoursAgo: 11,
      responseMin: 27,
      responder: { id: "u-mira", name: "mira", kind: "peer" },
    },
    {
      channelId: help.id,
      messageId: "m14",
      authorId: "u-sam",
      authorName: "sam",
      content: "What permissions does the install URL actually request?",
      hoursAgo: 7.2,
      responseMin: 11,
      responder: { id: "u-priya", name: "priya", kind: "staff" },
    },
  ];

  const replyCounts = new Map<string, { username: string; kind: string; count: number }>();

  for (const q of questions) {
    const askedAt = ago(q.hoursAgo);
    const firstResponseAt =
      q.responseMin != null && q.responder
        ? new Date(askedAt.getTime() + q.responseMin * 60_000)
        : null;
    await prisma.question.create({
      data: {
        guildId: DEMO_GUILD_ID,
        channelId: q.channelId,
        threadId: q.threadId,
        messageId: q.messageId,
        authorId: q.authorId,
        authorName: q.authorName,
        content: q.content,
        jumpUrl: `https://discord.com/channels/${DEMO_GUILD_ID}/${q.threadId ?? q.channelId}/${q.messageId}`,
        askedAt,
        firstResponseAt,
        firstResponseMs: q.responseMin != null ? q.responseMin * 60_000 : null,
        firstResponderId: q.responder?.id,
        firstResponderName: q.responder?.name,
        firstResponderKind: q.responder?.kind,
        resolvedAt: q.resolved && firstResponseAt ? new Date(firstResponseAt.getTime() + 20 * 60_000) : null,
        resolvedVia: q.resolved,
        alertedAt: q.alerted ? ago(q.hoursAgo - 1) : null,
      },
    });
    if (q.responder) {
      const current = replyCounts.get(q.responder.id) ?? {
        username: q.responder.name,
        kind: q.responder.kind,
        count: 0,
      };
      current.count += 1;
      replyCounts.set(q.responder.id, current);
    }
  }

  for (const [userId, row] of replyCounts) {
    await prisma.responder.create({
      data: {
        guildId: DEMO_GUILD_ID,
        userId,
        username: row.username,
        kind: row.kind,
        replyCount: row.count,
      },
    });
  }

  console.log("Seeded sample guild", DEMO_GUILD_ID);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
