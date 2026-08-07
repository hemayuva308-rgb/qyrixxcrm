import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { followUpCreateSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = followUpCreateSchema.safeParse({ ...body, leadId: params.id });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const lead = await prisma.lead.findUnique({ where: { id: params.id } });
  if (!lead || lead.isDeleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const followUp = await prisma.followUp.create({
    data: {
      leadId: lead.id,
      userId: user.id,
      date: new Date(parsed.data.date),
      method: parsed.data.method,
      notes: parsed.data.notes || null,
    },
  });

  await prisma.leadActivity.create({
    data: {
      leadId: lead.id,
      type: "FOLLOWUP_ADDED",
      message: `Follow-up scheduled (${parsed.data.method}) by ${user.name}`,
    },
  });

  // Move lead to FOLLOW_UP status if it's still early-stage
  if (["NEW", "CONTACTED", "REPLIED"].includes(lead.status)) {
    await prisma.lead.update({ where: { id: lead.id }, data: { status: "FOLLOW_UP" } });
  }

  return NextResponse.json({ followUp }, { status: 201 });
}
