import { NextResponse } from "next/server";
import { appUrl } from "@/lib/discord/oauth";
import { destroySession } from "@/lib/session";

export async function POST() {
  await destroySession();
  return NextResponse.redirect(new URL("/", appUrl()), { status: 303 });
}

export async function GET() {
  await destroySession();
  return NextResponse.redirect(new URL("/", appUrl()));
}
