import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { z } from "zod";

const schema = z.object({
  action: z.enum(["DONE", "SNOOZE_1H", "RESCHEDULE"]),
  newDate: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const followUp = await prisma.followUp.findUnique({ where: { id: params.id } });
  if (!followUp) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let updateData: { status: "DONE" | "PENDING"; date?: Date } = { status: "PENDING" };

  if (parsed.data.action === "DONE") {
    updateData = { status: "DONE" };
  } else if (parsed.data.action === "SNOOZE_1H") {
    const newDate = new Date(followUp.date.getTime() + 60 * 60 * 1000);
    updateData = { status: "PENDING", date: newDate };
  } else if (parsed.data.action === "RESCHEDULE" && parsed.data.newDate) {
    updateData = { status: "PENDING", date: new Date(parsed.data.newDate) };
  }

  const updated = await prisma.followUp.update({
    where: { id: params.id },
    data: updateData,
  });

  return NextResponse.json({ followUp: updated });
}
