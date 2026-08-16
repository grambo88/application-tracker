import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApplicationStatus } from "@/generated/prisma/enums";

// Rank used to build the "furthest stage ever reached" funnel. Terminal
// outcomes (rejected/ghosted/withdrawn) don't have a rank of their own -
// we look at the highest non-terminal stage the application passed through
// before landing there.
const STAGE_RANK: Partial<Record<ApplicationStatus, number>> = {
  SAVED: 0,
  APPLIED: 1,
  OA: 2,
  PHONE_SCREEN: 3,
  INTERVIEW: 4,
  OFFER: 5,
};

const STALE_DAYS = Number(process.env.STALE_APPLICATION_DAYS ?? 21);

export async function GET() {
  const applications = await prisma.application.findMany({
    include: { events: { select: { status: true } } },
  });

  const byStatus: Record<string, number> = {};
  for (const status of Object.keys(ApplicationStatus)) byStatus[status] = 0;

  const funnelCounts = { saved: 0, applied: 0, oa: 0, phoneScreen: 0, interview: 0, offer: 0 };
  let staleCount = 0;
  const now = Date.now();

  for (const app of applications) {
    byStatus[app.status] = (byStatus[app.status] ?? 0) + 1;

    const ranks = app.events
      .map((e) => STAGE_RANK[e.status])
      .filter((r): r is number => r !== undefined);
    if (STAGE_RANK[app.status] !== undefined) ranks.push(STAGE_RANK[app.status]!);
    const maxRank = ranks.length ? Math.max(...ranks) : -1;

    if (maxRank >= 0) funnelCounts.saved += 1;
    if (maxRank >= 1) funnelCounts.applied += 1;
    if (maxRank >= 2) funnelCounts.oa += 1;
    if (maxRank >= 3) funnelCounts.phoneScreen += 1;
    if (maxRank >= 4) funnelCounts.interview += 1;
    if (maxRank >= 5) funnelCounts.offer += 1;

    const inLimbo = (["APPLIED", "OA", "PHONE_SCREEN", "INTERVIEW"] as ApplicationStatus[]).includes(
      app.status
    );
    const daysSinceUpdate = (now - app.updatedAt.getTime()) / (1000 * 60 * 60 * 24);
    if (inLimbo && daysSinceUpdate >= STALE_DAYS) staleCount += 1;
  }

  const total = applications.length;
  const totalApplied = funnelCounts.applied;
  const interviewRate = totalApplied ? funnelCounts.interview / totalApplied : 0;
  const offerRate = totalApplied ? funnelCounts.offer / totalApplied : 0;
  const responseRate = totalApplied
    ? (funnelCounts.oa + (byStatus.REJECTED ?? 0)) / totalApplied
    : 0;

  const recentEvents = await prisma.statusEvent.findMany({
    orderBy: { occurredAt: "desc" },
    take: 15,
    include: { application: { select: { id: true, company: true, role: true } } },
  });

  const needsReviewCount = await prisma.emailMessage.count({ where: { reviewed: false } });

  return NextResponse.json({
    total,
    byStatus,
    funnel: funnelCounts,
    rates: { interviewRate, offerRate, responseRate },
    staleCount,
    needsReviewCount,
    recentEvents,
  });
}
