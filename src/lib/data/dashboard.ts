import { DEMO_GUILD_ID } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { summarizeGuild, type ChannelMetric, type QuestionMetric, type ResponderMetric } from "@/lib/metrics";
import { effectivePlan, historySince, stripeConfigured } from "@/lib/plan";
import type { SessionUser } from "@/lib/session";

export async function listAccessibleGuilds(session: SessionUser | null) {
  const ids = new Set<string>([DEMO_GUILD_ID, ...(session?.guildIds ?? [])]);
  const guilds = await prisma.guild.findMany({
    where: { id: { in: [...ids] } },
    orderBy: [{ isDemo: "desc" }, { name: "asc" }],
  });
  if (!guilds.some((g) => g.id === DEMO_GUILD_ID)) {
    return guilds;
  }
  return guilds;
}

export async function loadDashboard(guildId: string) {
  const guild = await prisma.guild.findUnique({
    where: { id: guildId },
    include: {
      channels: { orderBy: { position: "asc" } },
      responders: true,
    },
  });
  if (!guild) return null;

  const plan = effectivePlan(guild.plan);
  const since = historySince(plan);
  const questions = await prisma.question.findMany({
    where: { guildId, askedAt: { gte: since } },
    include: { channel: true },
    orderBy: { askedAt: "desc" },
  });

  const questionMetrics: QuestionMetric[] = questions.map((q) => ({
    channelId: q.channelId,
    channelName: q.channel.name,
    authorName: q.authorName,
    authorId: q.authorId,
    content: q.content,
    askedAt: q.askedAt,
    jumpUrl: q.jumpUrl,
    firstResponseAt: q.firstResponseAt,
    firstResponseMs: q.firstResponseMs,
    firstResponderName: q.firstResponderName,
    firstResponderKind: q.firstResponderKind,
    resolvedAt: q.resolvedAt,
  }));

  const channelMetrics: ChannelMetric[] = guild.channels.map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    slaMinutes: c.slaMinutes,
    watched: c.watched,
  }));

  const responderMetrics: ResponderMetric[] = guild.responders.map((r) => ({
    userId: r.userId,
    username: r.username,
    kind: r.kind,
    replyCount: r.replyCount,
  }));

  return {
    guild: {
      id: guild.id,
      name: guild.name,
      isDemo: guild.isDemo,
      storedPlan: guild.plan,
      plan,
      stripeBypass: !stripeConfigured(),
      staffRoleIds: guild.staffRoleIds,
      cachedRoles: Array.isArray(guild.cachedRoles) ? guild.cachedRoles : [],
      alertChannelId: guild.alertChannelId,
      historyDays: plan === "paid" ? 90 : 7,
    },
    channels: guild.channels,
    summary: summarizeGuild({
      questions: questionMetrics,
      channels: channelMetrics,
      responders: responderMetrics,
    }),
  };
}

export function canAccessGuild(session: SessionUser | null, guildId: string) {
  if (guildId === DEMO_GUILD_ID) return true;
  if (!session) return false;
  return session.guildIds.includes(guildId);
}
