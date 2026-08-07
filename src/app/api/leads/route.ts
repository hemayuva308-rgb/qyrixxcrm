import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { leadCreateSchema } from "@/lib/validation";
import { findPossibleDuplicates } from "@/lib/duplicates";
import { calculateLeadScore } from "@/lib/scoring";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(50, Number(searchParams.get("pageSize") || 20));

  const where: { isDeleted: boolean; status?: any; priority?: any; ownerId?: string; OR?: any[] } = { 
    isDeleted: false 
  };

  if (!can(user.role, "LEAD_VIEW_ALL")) {
    if (user.role === "SALES_MANAGER") {
      where.status = {
        in: [
          "QUALIFIED",
          "HANDOVER_REQUESTED",
          "HANDOVER_ACCEPTED",
          "SALES_DISCUSSION",
          "PROPOSAL_SENT",
          "NEGOTIATION",
          "CONVERTED",
          "LOST",
        ],
      };
    } else {
      where.ownerId = user.id;
    }
  }

  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (q) {
    where.OR = [
      { leadName: { contains: q } },
      { businessName: { contains: q } },
      { phone: { contains: q } },
      { email: { contains: q } },
    ];
  }

  const [leads, totalCount] = await Promise.all([
    prisma.lead.findMany({
      where: where as any,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        services: { include: { service: true } },
        followUps: { where: { status: "PENDING" }, orderBy: { date: "asc" }, take: 1 },
      },
    }),
    prisma.lead.count({ where: where as any }),
  ]);

  const shaped = leads.map((lead) => ({
    ...lead,
    serviceNames: lead.services.map((s) => s.service.name),
    nextFollowUp: lead.followUps[0]?.date ?? null,
  }));

  return NextResponse.json({
    leads: shaped,
    pagination: { page, pageSize, totalCount, totalPages: Math.ceil(totalCount / pageSize) },
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user.role, "LEAD_CREATE")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = leadCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const data = parsed.data;

  // Duplicate detection
  const forceCreate = new URL(req.url).searchParams.get("force") === "true";
  if (!forceCreate) {
    const dupes = await findPossibleDuplicates({
      phone: data.phone,
      email: data.email || undefined,
      businessName: data.businessName || undefined,
      website: data.website || undefined,
    });
    if (dupes.length > 0) {
      return NextResponse.json(
        { possibleDuplicates: dupes, requiresConfirmation: true },
        { status: 409 }
      );
    }
  }

  const score = calculateLeadScore(
    { priority: data.priority, status: "NEW", createdAt: new Date() },
    []
  );

  const lead = await prisma.lead.create({
    data: {
      leadName: data.leadName,
      businessName: data.businessName || null,
      jobTitle: data.jobTitle || null,
      phone: data.phone,
      whatsapp: data.whatsapp || null,
      email: data.email || null,
      businessType: data.businessType || null,
      industry: data.industry || null,
      location: data.location || null,
      website: data.website || null,
      instagram: data.instagram || null,
      linkedin: data.linkedin || null,
      facebook: data.facebook || null,
      requirement: data.requirement || null,
      painPoint: data.painPoint || null,
      expectedSolution: data.expectedSolution || null,
      budgetRange: data.budgetRange || null,
      timeline: data.timeline || null,
      priority: data.priority,
      status: "NEW",
      score,
      ownerId: user.id,
      createdById: user.id,
      services: { create: data.serviceIds.map((id) => ({ serviceId: id })) },
      activities: {
        create: { type: "CREATED", message: `Lead created by ${user.name}` },
      },
      ...(data.notes
        ? { notes: { create: { userId: user.id, content: data.notes } } }
        : {}),
    },
    include: { services: { include: { service: true } } },
  });

  return NextResponse.json({ lead }, { status: 201 });
}