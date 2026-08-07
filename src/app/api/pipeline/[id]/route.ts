import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { z } from "zod";

const schema = z.object({
  stage: z.string().optional(),
  dealValue: z.number().nullable().optional(),
  closingDate: z.string().nullable().optional(),
  proposalStatus: z.string().nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user.role, "PIPELINE_MANAGE")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const pipeline = await prisma.salesPipeline.upsert({
    where: { leadId: params.id },
    create: { leadId: params.id, ...parsed.data, closingDate: parsed.data.closingDate ? new Date(parsed.data.closingDate) : null },
    update: { ...parsed.data, closingDate: parsed.data.closingDate ? new Date(parsed.data.closingDate) : undefined },
  });

  if (parsed.data.stage === "WON") {
    await prisma.lead.update({ where: { id: params.id }, data: { status: "CONVERTED" } });
  } else if (parsed.data.stage === "LOST") {
    await prisma.lead.update({ where: { id: params.id }, data: { status: "LOST" } });
  }

  await prisma.leadActivity.create({
    data: {
      leadId: params.id,
      type: "PIPELINE_UPDATE",
      message: `${user.name} updated the sales pipeline`,
    },
  });

  return NextResponse.json({ pipeline });
}
