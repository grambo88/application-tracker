import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createApplicationSchema } from "@/lib/validation";
import { ApplicationStatus } from "@/generated/prisma/enums";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const query = searchParams.get("q");

  const applications = await prisma.application.findMany({
    where: {
      ...(status && status !== "ALL"
        ? { status: status as ApplicationStatus }
        : {}),
      ...(query
        ? {
            OR: [
              { company: { contains: query } },
              { role: { contains: query } },
            ],
          }
        : {}),
    },
    include: {
      _count: { select: { emails: true } },
      events: { orderBy: { occurredAt: "desc" }, take: 1 },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({ applications });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = createApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const status = data.status ?? "APPLIED";

  const application = await prisma.application.create({
    data: {
      company: data.company,
      role: data.role,
      location: data.location ?? null,
      url: data.url ?? null,
      source: data.source ?? null,
      salaryMin: data.salaryMin ?? null,
      salaryMax: data.salaryMax ?? null,
      notes: data.notes ?? null,
      status,
      appliedAt: data.appliedAt
        ? new Date(data.appliedAt)
        : status === "APPLIED"
          ? new Date()
          : null,
      events: {
        create: {
          status,
          note: "Added manually",
        },
      },
    },
  });

  return NextResponse.json({ application }, { status: 201 });
}
