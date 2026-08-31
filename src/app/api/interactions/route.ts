import { InteractionResponseType, InteractionType, verifyKey } from "discord-interactions";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest) {
  const publicKey = process.env.DISCORD_PUBLIC_KEY;
  if (!publicKey) {
    return NextResponse.json({ error: "DISCORD_PUBLIC_KEY unset" }, { status: 501 });
  }
  const signature = req.headers.get("x-signature-ed25519");
  const timestamp = req.headers.get("x-signature-timestamp");
  const raw = await req.text();
  if (!signature || !timestamp || !verifyKey(raw, signature, timestamp, publicKey)) {
    return NextResponse.json({ error: "Bad signature" }, { status: 401 });
  }

  const body = JSON.parse(raw) as {
    type: number;
    guild_id?: string;
    data?: { name?: string };
  };

  if (body.type === InteractionType.PING) {
    return NextResponse.json({ type: InteractionResponseType.PONG });
  }

  if (body.type === InteractionType.APPLICATION_COMMAND && body.data?.name === "coverage") {
    const unanswered = body.guild_id
      ? await prisma.question.count({
          where: { guildId: body.guild_id, firstResponseAt: null },
        })
      : 0;
    return NextResponse.json({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: {
        content: `${unanswered} unanswered question${unanswered === 1 ? "" : "s"} in the Coverage queue.`,
        flags: 64,
      },
    });
  }

  return NextResponse.json({ error: "Unknown interaction" }, { status: 400 });
}
