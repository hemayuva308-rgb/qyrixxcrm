import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const bucket = new URL(req.url).searchParams.get("bucket") || "today";

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const leadWhere =
    user.role === "LEAD_GENERATOR"
      ? { ownerId: user.id, isDeleted: false }
      : { isDeleted: false };
  const leadIds = (
    await prisma.lead.findMany({ where: leadWhere, select: { id: true } })
  ).map((l) => l.id);

  let dateFilter = {};
  let statusFilter: "PENDING" | "DONE" = "PENDING";

  if (bucket === "today") dateFilter = { gte: startOfDay, lt: endOfDay };
  else if (bucket === "overdue") dateFilter = { lt: startOfDay };
  else if (bucket === "upcoming") dateFilter = { gte: endOfDay };
  else if (bucket === "completed") statusFilter = "DONE";

  const followUps = await prisma.followUp.findMany({
    where: {
      leadId: { in: leadIds },
      status: statusFilter,
      ...(bucket !== "completed" ? { date: dateFilter } : {}),
    },
    orderBy: { date: bucket === "completed" ? "desc" : "asc" },
    take: 50,
    include: {
      lead: {
        select: { id: true, leadName: true, businessName: true, phone: true, whatsapp: true },
      },
    },
  });

  return NextResponse.json({ followUps });
}
