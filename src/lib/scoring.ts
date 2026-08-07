import type { Lead, FollowUp } from "@prisma/client";

export function calculateLeadScore(
  lead: Pick<Lead, "priority" | "status" | "createdAt">,
  followUps: Pick<FollowUp, "date" | "status">[]
): number {
  let score = 0;

  const priorityPoints: Record<string, number> = {
    HOT: 30,
    WARM: 18,
    COLD: 6,
  };
  score += priorityPoints[lead.priority as string] ?? 0;

  const statusPoints: Record<string, number> = {
    NEW: 2,
    CONTACTED: 8,
    REPLIED: 15,
    INTERESTED: 25,
    FOLLOW_UP: 20,
    QUALIFIED: 35,
    HANDOVER_REQUESTED: 40,
    HANDOVER_ACCEPTED: 45,
    SALES_DISCUSSION: 50,
    PROPOSAL_SENT: 55,
    NEGOTIATION: 60,
    CONVERTED: 100,
    LOST: 0,
    NOT_INTERESTED: 0,
  };
  score += statusPoints[lead.status as string] ?? 0;

  const completed = followUps.filter((f) => f.status === "DONE").length;
  score += Math.min(completed * 4, 20);

  const recentActivity = followUps.some((f) => {
    const days = (Date.now() - new Date(f.date).getTime()) / 86_400_000;
    return days >= 0 && days <= 3;
  });
  if (recentActivity) score += 10;

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function scoreLabel(score: number): { label: string; emoji: string } {
  if (score >= 75) return { label: "Hot", emoji: "🔥" };
  if (score >= 45) return { label: "Warm", emoji: "🟡" };
  return { label: "Cold", emoji: "🧊" };
}

export function isStale(lastActivityDate: Date | null, thresholdDays = 14): boolean {
  if (!lastActivityDate) return true;
  const days = (Date.now() - lastActivityDate.getTime()) / 86_400_000;
  return days > thresholdDays;
}