import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { handoverRequestSchema, handoverDecisionSchema } from "@/lib/validation";

// Request a handover (Lead Generator, once lead is Qualified)
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user.role, "HANDOVER_REQUEST")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = handoverRequestSchema.safeParse({ ...body, leadId: params.id });
  if (!parsed.success) {
    return NextResponse.json({ error: "Conversation summary is required" }, { status: 400 });
  }

  const lead = await prisma.lead.findUnique({ where: { id: params.id } });
  if (!lead || lead.isDeleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (lead.status !== "QUALIFIED") {
    return NextResponse.json(
      { error: "Lead must be Qualified before requesting a handover." },
      { status: 400 }
    );
  }

  const handover = await prisma.handover.create({
    data: {
      leadId: lead.id,
      requestedById: user.id,
      conversationSummary: parsed.data.conversationSummary,
      status: "REQUESTED",
    },
  });

  await prisma.lead.update({
    where: { id: lead.id },
    data: { status: "HANDOVER_REQUESTED" },
  });

  await prisma.leadActivity.create({
    data: {
      leadId: lead.id,
      type: "HANDOVER_REQUESTED",
      message: `${user.name} requested a sales handover`,
    },
  });

  // Notify all Sales Managers
  const salesManagers = await prisma.user.findMany({
    where: { role: "SALES_MANAGER", isActive: true },
  });
  await prisma.notification.createMany({
    data: salesManagers.map((sm) => ({
      userId: sm.id,
      title: "New Handover Request",
      message: `${lead.leadName} (${lead.businessName ?? "—"}) is ready for handover.`,
    })),
  });

  return NextResponse.json({ handover }, { status: 201 });
}

// Decide on a handover (Sales Manager / Admin)
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user.role, "HANDOVER_DECIDE")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const handover = await prisma.handover.findUnique({ where: { leadId: params.id } });
  if (!handover) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const parsed = handoverDecisionSchema.safeParse({ ...body, handoverId: handover.id });
  if (!parsed.success) return NextResponse.json({ error: "Invalid decision" }, { status: 400 });

  const statusMap = {
    ACCEPTED: "HANDOVER_ACCEPTED",
    REJECTED: "QUALIFIED",
    MORE_INFO_REQUESTED: "QUALIFIED",
  } as const;

  const updatedHandover = await prisma.handover.update({
    where: { id: handover.id },
    data: {
      status: parsed.data.decision,
      assignedToId: parsed.data.decision === "ACCEPTED" ? user.id : null,
    },
  });

  await prisma.lead.update({
    where: { id: params.id },
    data: { status: statusMap[parsed.data.decision] },
  });

  if (parsed.data.decision === "ACCEPTED") {
    await prisma.salesPipeline.upsert({
      where: { leadId: params.id },
      create: { leadId: params.id, stage: "ACCEPTED" },
      update: { stage: "ACCEPTED" },
    });
  }

  await prisma.leadActivity.create({
    data: {
      leadId: params.id,
      type: "HANDOVER_DECISION",
      message: `${user.name} marked handover as ${parsed.data.decision.replace("_", " ")}`,
    },
  });

  await prisma.notification.create({
    data: {
      userId: handover.requestedById,
      title: "Handover Update",
      message: `Your handover request was ${parsed.data.decision.replace("_", " ").toLowerCase()}.`,
    },
  });

  return NextResponse.json({ handover: updatedHandover });
}
