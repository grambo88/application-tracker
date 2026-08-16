import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateApplicationSchema } from "@/lib/validation";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  const application = await prisma.application.findUnique({
    where: { id },
    include: {
      events: { orderBy: { occurredAt: "desc" } },
      emails: { orderBy: { receivedAt: "desc" } },
    },
  });

  if (!application) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ application });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const parsed = updateApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const existing = await prisma.application.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const data = parsed.data;
  const statusChanged = data.status && data.status !== existing.status;

  const application = await prisma.application.update({
    where: { id },
    data: {
      ...data,
      appliedAt: data.appliedAt !== undefined
        ? data.appliedAt
          ? new Date(data.appliedAt)
          : null
        : undefined,
      ...(statusChanged
        ? {
            events: {
              create: { status: data.status!, note: "Status updated manually" },
            },
          }
        : {}),
    },
  });

  return NextResponse.json({ application });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;
  await prisma.application.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
