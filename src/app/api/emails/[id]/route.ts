import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateEmailSchema } from "@/lib/validation";
import { classificationToStatus } from "@/lib/classifier";
import { ApplicationStatus } from "@/generated/prisma/enums";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();
  const parsed = updateEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const email = await prisma.emailMessage.findUnique({ where: { id } });
  if (!email) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const data = parsed.data;
  let applicationId = data.applicationId;

  if (data.createApplication) {
    const status = classificationToStatus(email.classification) ?? ApplicationStatus.APPLIED;
    const created = await prisma.application.create({
      data: {
        company: data.createApplication.company,
        role: data.createApplication.role,
        status,
        appliedAt: email.receivedAt,
        events: { create: { status, note: `Linked from email: "${email.subject}"` } },
      },
    });
    applicationId = created.id;
  } else if (applicationId) {
    const target = await prisma.application.findUnique({ where: { id: applicationId } });
    if (!target) {
      return NextResponse.json({ error: "Target application not found" }, { status: 404 });
    }
    const nextStatus = classificationToStatus(email.classification);
    if (nextStatus && nextStatus !== target.status) {
      await prisma.application.update({
        where: { id: applicationId },
        data: { status: nextStatus },
      });
      await prisma.statusEvent.create({
        data: {
          applicationId,
          status: nextStatus,
          note: `Linked from email: "${email.subject}"`,
          occurredAt: email.receivedAt,
        },
      });
    }
  }

  const updated = await prisma.emailMessage.update({
    where: { id },
    data: {
      ...(applicationId !== undefined ? { applicationId } : {}),
      reviewed: data.reviewed ?? true,
    },
    include: { application: { select: { id: true, company: true, role: true } } },
  });

  return NextResponse.json({ email: updated });
}
