import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";

async function authorizeLeadAccess(leadId: string, userId: string, role: string) {
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead || lead.isDeleted) return null;
  if (can(role, "LEAD_VIEW_ALL")) return lead;
  if (role === "SALES_MANAGER") return lead; // scoped further by status in list view
  if (lead.ownerId === userId) return lead;
  return null;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const authorized = await authorizeLeadAccess(params.id, user.id, user.role);
  if (!authorized) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const lead = await prisma.lead.findUnique({
    where: { id: params.id },
    include: {
      services: { include: { service: true } },
      tags: { include: { tag: true } },
      followUps: { orderBy: { date: "desc" }, include: { user: { select: { name: true } } } },
      notes: { orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } },
      activities: { orderBy: { createdAt: "desc" }, take: 30 },
      owner: { select: { id: true, name: true } },
      handover: true,
      pipeline: true,
      payments: { orderBy: { createdAt: "desc" } },
      source: true,
      territory: true,
    },
  });

  return NextResponse.json({ lead });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const authorized = await authorizeLeadAccess(params.id, user.id, user.role);
  if (!authorized) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!can(user.role, "LEAD_EDIT_OWN")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const allowedFields = [
    "leadName",
    "businessName",
    "jobTitle",
    "phone",
    "whatsapp",
    "email",
    "businessType",
    "industry",
    "location",
    "website",
    "instagram",
    "linkedin",
    "facebook",
    "requirement",
    "painPoint",
    "expectedSolution",
    "budgetRange",
    "timeline",
    "priority",
  ];
  const data: Record<string, unknown> = {};
  for (const field of allowedFields) {
    if (field in body) data[field] = body[field];
  }

  const lead = await prisma.lead.update({
    where: { id: params.id },
    data: {
      ...data,
      activities: {
        create: { type: "UPDATED", message: `Lead details updated by ${user.name}` },
      },
    },
  });

  return NextResponse.json({ lead });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user.role, "LEAD_SOFT_DELETE")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const authorized = await authorizeLeadAccess(params.id, user.id, user.role);
  if (!authorized) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.lead.update({
    where: { id: params.id },
    data: {
      isDeleted: true,
      activities: {
        create: { type: "DELETED", message: `Lead removed by ${user.name}` },
      },
    },
  });

  return NextResponse.json({ ok: true });
}