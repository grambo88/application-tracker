import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const filter = searchParams.get("filter"); // "needs-review" | "all"

  const emails = await prisma.emailMessage.findMany({
    where: filter === "needs-review" ? { reviewed: false } : undefined,
    include: { application: { select: { id: true, company: true, role: true } } },
    orderBy: { receivedAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ emails });
}
