import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/rbac";

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user.role, "USER_MANAGE")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  if (params.id === user.id) {
    return NextResponse.json({ error: "You cannot remove your own account" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: params.id } });
  if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });

  await prisma.user.update({ where: { id: params.id }, data: { isActive: false } });

  await prisma.auditLog.create({
    data: { userId: user.id, action: "USER_REMOVED", details: `Removed user ${target.email}` },
  });

  return NextResponse.json({ ok: true });
}