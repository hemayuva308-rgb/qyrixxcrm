import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { leadStatusUpdateSchema } from "@/lib/validation";
import { calculateLeadScore } from "@/lib/scoring";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = leadStatusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const lead = await prisma.lead.findUnique({ where: { id: params.id } });
  if (!lead || lead.isDeleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (lead.ownerId !== user.id && !["SUPER_ADMIN", "ADMIN", "SALES_MANAGER"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const followUps = await prisma.followUp.findMany({
    where: { leadId: lead.id },
    select: { date: true, status: true },
  });

  const newScore = calculateLeadScore(
    { priority: lead.priority, status: parsed.data.status, createdAt: lead.createdAt },
    followUps
  );

  const updated = await prisma.lead.update({
    where: { id: lead.id },
    data: {
      status: parsed.data.status,
      score: newScore,
      activities: {
        create: {
          type: "STATUS_CHANGE",
          message: `Status changed from ${lead.status} to ${parsed.data.status} by ${user.name}`,
        },
      },
    },
  });

  return NextResponse.json({ lead: updated });
}
