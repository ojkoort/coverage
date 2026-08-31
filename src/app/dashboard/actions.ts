"use server";

import { revalidatePath } from "next/cache";
import { DEMO_GUILD_ID, FREE_CHANNEL_LIMIT } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { syncGuildFromApi } from "@/lib/discord/sync";
import { canAccessGuild } from "@/lib/data/dashboard";
import { effectivePlan } from "@/lib/plan";
import { getSession } from "@/lib/session";

async function requireGuild(guildId: string) {
  const session = await getSession();
  if (!canAccessGuild(session, guildId)) {
    throw new Error("You do not have access to this server.");
  }
  const guild = await prisma.guild.findUnique({ where: { id: guildId } });
  if (!guild) throw new Error("Server not found.");
  return guild;
}

export async function saveGuildSettings(formData: FormData): Promise<{ error?: string }> {
  const guildId = String(formData.get("guildId") ?? "");
  try {
    const guild = await requireGuild(guildId);
    const alertChannelId = String(formData.get("alertChannelId") ?? "") || null;
    const staffRoleIds = formData.getAll("staffRoleId").map(String);

    const channels = await prisma.channel.findMany({ where: { guildId } });
    const plan = effectivePlan(guild.plan);
    let watchedCount = 0;

    for (const channel of channels) {
      const watched = formData.get(`watched:${channel.id}`) === "on";
      const slaRaw = Number(formData.get(`sla:${channel.id}`));
      const slaMinutes = Number.isFinite(slaRaw)
        ? Math.min(24 * 60, Math.max(5, Math.round(slaRaw)))
        : channel.slaMinutes;
      if (watched) watchedCount += 1;
      if (plan === "free" && watchedCount > FREE_CHANNEL_LIMIT) {
        return {
          error: `Free plan includes ${FREE_CHANNEL_LIMIT} watched channel. Upgrade to watch more.`,
        };
      }
      await prisma.channel.update({
        where: { id: channel.id },
        data: { watched, slaMinutes },
      });
    }

    await prisma.guild.update({
      where: { id: guildId },
      data: { alertChannelId, staffRoleIds },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");
    return {};
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save settings." };
  }
}

export async function refreshDiscord(guildId: string) {
  const guild = await requireGuild(guildId);
  if (guild.isDemo || guildId === DEMO_GUILD_ID) return;
  await syncGuildFromApi(guildId);
  revalidatePath("/dashboard/settings");
}
