import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const categories = await prisma.serviceCategory.findMany({
    include: { services: true },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ categories });
}
