import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { noteCreateSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = noteCreateSchema.safeParse({ ...body, leadId: params.id });
  if (!parsed.success) {
    return NextResponse.json({ error: "Note cannot be empty" }, { status: 400 });
  }

  const note = await prisma.note.create({
    data: { leadId: params.id, userId: user.id, content: parsed.data.content },
  });

  await prisma.leadActivity.create({
    data: { leadId: params.id, type: "NOTE_ADDED", message: `${user.name} added a note` },
  });

  return NextResponse.json({ note }, { status: 201 });
}
