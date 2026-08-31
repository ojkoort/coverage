import type { Client, TextBasedChannel } from "discord.js";
import { claimAlertSlot, shouldPostSlaAlert } from "@/lib/alerts";
import { prisma } from "@/lib/db";
import { alertsEnabledForPlan, effectivePlan } from "@/lib/plan";
import { formatAge } from "@/lib/format";

export async function scanSlaBreaches(client: Client) {
  const open = await prisma.question.findMany({
    where: {
      firstResponseAt: null,
      alertedAt: null,
    },
    include: { channel: true, guild: true },
    orderBy: { askedAt: "asc" },
    take: 100,
  });

  const now = new Date();
  for (const question of open) {
    const plan = effectivePlan(question.guild.plan);
    const alertsEnabled = alertsEnabledForPlan(plan) && Boolean(question.guild.alertChannelId);
    if (
      !shouldPostSlaAlert({
        askedAt: question.askedAt,
        now,
        slaMinutes: question.channel.slaMinutes,
        firstResponseAt: question.firstResponseAt,
        alertedAt: question.alertedAt,
        alertsEnabled,
      })
    ) {
      continue;
    }

    if (claimAlertSlot(question.alertedAt) === "skip") continue;

    const claimed = await prisma.question.updateMany({
      where: { id: question.id, alertedAt: null },
      data: { alertedAt: now },
    });
    if (claimed.count !== 1) continue;

    const alertChannelId = question.guild.alertChannelId;
    if (!alertChannelId) continue;

    try {
      const channel = await client.channels.fetch(alertChannelId);
      if (!channel || !channel.isTextBased() || channel.isDMBased()) {
        await prisma.question.update({ where: { id: question.id }, data: { alertedAt: null } });
        continue;
      }
      await postAlert(channel, question.channel.name, question.content, question.jumpUrl, question.askedAt, question.channel.slaMinutes, now);
    } catch (error) {
      console.error("[coverage] failed to post SLA alert", error);
      await prisma.question.update({ where: { id: question.id }, data: { alertedAt: null } });
    }
  }
}

async function postAlert(
  channel: TextBasedChannel,
  channelName: string,
  content: string,
  jump: string,
  askedAt: Date,
  slaMinutes: number,
  now: Date,
) {
  if (!("send" in channel)) return;
  const age = formatAge(askedAt, now);
  await channel.send({
    content: [
      `**SLA miss** in #${channelName} (${age} old, SLA ${slaMinutes}m)`,
      content ? `> ${content.slice(0, 180)}` : null,
      jump,
    ]
      .filter(Boolean)
      .join("\n"),
    allowedMentions: { parse: [] },
  });
}
