import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TopBar } from "@/components/TopBar";
import { StatusBadge } from "@/components/StatusBadge";
import type { Prisma } from "@prisma/client";
import type { LeadStatus } from "@/lib/validation";
import Link from "next/link";

function scopeWhere(role: string, userId: string): Prisma.LeadWhereInput {
  if (role === "LEAD_GENERATOR") return { ownerId: userId, isDeleted: false };
  if (role === "SALES_MANAGER")
    return {
      isDeleted: false,
      status: {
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
      },
    };
  return { isDeleted: false }; // ADMIN / SUPER_ADMIN
}

const KPI_STATUSES: { key: LeadStatus; label: string }[] = [
  { key: "NEW", label: "New" },
  { key: "CONTACTED", label: "Contacted" },
  { key: "REPLIED", label: "Replied" },
  { key: "INTERESTED", label: "Interested" },
  { key: "QUALIFIED", label: "Qualified" },
  { key: "HANDOVER_REQUESTED", label: "Handover" },
  { key: "CONVERTED", label: "Converted" },
  { key: "LOST", label: "Lost" },
];

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const where = scopeWhere(user.role, user.id);

  const [total, byStatus, followUpDue, recentLeads, servicesGrouped] =
    await Promise.all([
      prisma.lead.count({ where }),
      prisma.lead.groupBy({ by: ["status"], where, _count: true }),
      prisma.lead.count({
        where: { ...where, status: "FOLLOW_UP" },
      }),
      prisma.lead.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, leadName: true, businessName: true, status: true, createdAt: true },
      }),
      prisma.leadService.groupBy({
        by: ["serviceId"],
        _count: true,
        orderBy: { _count: { serviceId: "desc" } },
        take: 5,
      }),
    ]);

  const statusCounts = Object.fromEntries(
    byStatus.map((s) => [s.status, s._count])
  ) as Record<LeadStatus, number>;

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const leadIds = (await prisma.lead.findMany({ where, select: { id: true } })).map(
    (l) => l.id
  );

  const [todayFollowUps, overdueFollowUps, upcomingFollowUps] = await Promise.all([
    prisma.followUp.count({
      where: {
        leadId: { in: leadIds },
        status: "PENDING",
        date: { gte: startOfDay, lt: endOfDay },
      },
    }),
    prisma.followUp.count({
      where: { leadId: { in: leadIds }, status: "PENDING", date: { lt: startOfDay } },
    }),
    prisma.followUp.count({
      where: { leadId: { in: leadIds }, status: "PENDING", date: { gte: endOfDay } },
    }),
  ]);

  const converted = statusCounts.CONVERTED || 0;
  const conversionRate = total > 0 ? Math.round((converted / total) * 100) : 0;

  const serviceNames = await prisma.service.findMany({
    where: { id: { in: servicesGrouped.map((s) => s.serviceId) } },
    select: { id: true, name: true },
  });
  const serviceNameMap = Object.fromEntries(serviceNames.map((s) => [s.id, s.name]));

  return (
    <div>
      <TopBar title="Dashboard" />
      <div className="px-4 md:px-8 py-6 max-w-6xl mx-auto space-y-6">
        <div className="hidden md:block">
          <h1 className="text-2xl font-semibold text-ink">Dashboard</h1>
          <p className="text-sm text-grey-600">
            Welcome back, {user.name.split(" ")[0]}. Here&apos;s what&apos;s happening.
          </p>
        </div>

        {/* KPI numbers first (mobile priority) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard label="Total Leads" value={total} />
          {KPI_STATUSES.map((s) => (
            <KpiCard key={s.key} label={s.label} value={statusCounts[s.key] || 0} />
          ))}
          <KpiCard label="Conversion Rate" value={`${conversionRate}%`} />
        </div>

        {/* Follow-ups */}
        <div>
          <h2 className="text-sm font-semibold text-grey-700 mb-2">Follow-ups</h2>
          <div className="grid grid-cols-3 gap-3">
            <KpiCard label="Today" value={todayFollowUps} />
            <KpiCard label="Overdue" value={overdueFollowUps} emphasize />
            <KpiCard label="Upcoming" value={upcomingFollowUps} />
          </div>
        </div>

        {/* Lead funnel */}
        <div className="card p-4">
          <h2 className="text-sm font-semibold text-grey-700 mb-3">Lead Funnel</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {[
              "NEW",
              "CONTACTED",
              "REPLIED",
              "INTERESTED",
              "QUALIFIED",
              "HANDOVER_REQUESTED",
              "CONVERTED",
            ].map((s, i, arr) => (
              <span key={s} className="flex items-center gap-2">
                <span className="rounded-full bg-grey-100 border border-grey-300 px-2.5 py-1">
                  {s.replace("_", " ")}: {statusCounts[s as LeadStatus] || 0}
                </span>
                {i < arr.length - 1 && <span className="text-grey-400">→</span>}
              </span>
            ))}
          </div>
        </div>

        {/* Leads by service */}
        {servicesGrouped.length > 0 && (
          <div className="card p-4">
            <h2 className="text-sm font-semibold text-grey-700 mb-3">Leads by Service</h2>
            <ul className="space-y-2">
              {servicesGrouped.map((s) => (
                <li key={s.serviceId} className="flex items-center justify-between text-sm">
                  <span className="text-charcoal">{serviceNameMap[s.serviceId]}</span>
                  <span className="text-grey-600">{s._count}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Recent leads */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-grey-700">Recent Leads</h2>
            <Link href="/leads" className="text-xs font-medium text-ink underline">
              View all
            </Link>
          </div>
          <ul className="divide-y divide-grey-100">
            {recentLeads.map((lead) => (
              <li key={lead.id} className="py-2.5">
                <Link href={`/leads/${lead.id}`} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{lead.leadName}</p>
                    {lead.businessName && (
                      <p className="text-xs text-grey-500 truncate">{lead.businessName}</p>
                    )}
                  </div>
                  <StatusBadge status={lead.status} />
                </Link>
              </li>
            ))}
            {recentLeads.length === 0 && (
              <p className="text-sm text-grey-500 py-4 text-center">No leads yet.</p>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: number | string;
  emphasize?: boolean;
}) {
  return (
    <div className={`card p-4 ${emphasize ? "border-ink" : ""}`}>
      <p className="text-2xl font-semibold text-ink">{value}</p>
      <p className="text-xs text-grey-600 mt-0.5">{label}</p>
    </div>
  );
}
