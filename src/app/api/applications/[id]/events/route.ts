import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createStatusEventSchema } from "@/lib/validation";

interface Params {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const parsed = createStatusEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const application = await prisma.application.findUnique({ where: { id } });
  if (!application) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const data = parsed.data;
  const occurredAt = data.occurredAt ? new Date(data.occurredAt) : new Date();

  const [event] = await prisma.$transaction([
    prisma.statusEvent.create({
      data: {
        applicationId: id,
        status: data.status,
        note: data.note ?? null,
        occurredAt,
      },
    }),
    prisma.application.update({
      where: { id },
      data: { status: data.status },
    }),
  ]);

  return NextResponse.json({ event }, { status: 201 });
}
