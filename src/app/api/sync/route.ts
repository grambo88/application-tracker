import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isEmailConfigured, syncEmails } from "@/lib/emailSync";

export async function GET() {
  const syncState = await prisma.syncState.findUnique({ where: { id: "singleton" } });
  return NextResponse.json({
    configured: isEmailConfigured(),
    lastSyncedAt: syncState?.lastSyncedAt ?? null,
  });
}

export async function POST() {
  if (!isEmailConfigured()) {
    return NextResponse.json(
      {
        error:
          "Email account is not configured. Set EMAIL_HOST, EMAIL_USER, and EMAIL_PASSWORD in your environment.",
      },
      { status: 400 }
    );
  }

  try {
    const summary = await syncEmails();
    return NextResponse.json({ summary });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Sync failed" },
      { status: 500 }
    );
  }
}
