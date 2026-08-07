import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TopBar } from "@/components/TopBar";
import { can } from "@/lib/rbac";

export default async function AnalyticsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user.role, "ANALYTICS_VIEW_ALL")) redirect("/dashboard");

  const [total, converted, lost, byGenerator, bySource] = await Promise.all([
    prisma.lead.count({ where: { isDeleted: false } }),
    prisma.lead.count({ where: { isDeleted: false, status: "CONVERTED" } }),
    prisma.lead.count({ where: { isDeleted: false, status: "LOST" } }),
    prisma.lead.groupBy({
      by: ["ownerId"],
      where: { isDeleted: false },
      _count: true,
      orderBy: { _count: { ownerId: "desc" } },
      take: 10,
    }),
    prisma.lead.groupBy({
      by: ["sourceId"],
      where: { isDeleted: false, sourceId: { not: null } },
      _count: true,
    }),
  ]);

  const owners = await prisma.user.findMany({
    where: { id: { in: byGenerator.map((g) => g.ownerId) } },
    select: { id: true, name: true },
  });
  const ownerMap = Object.fromEntries(owners.map((o) => [o.id, o.name]));

  const sources = await prisma.leadSource.findMany({
    where: { id: { in: bySource.map((s) => s.sourceId!).filter(Boolean) } },
  });
  const sourceMap = Object.fromEntries(sources.map((s) => [s.id, s.name]));

  const conversionRate = total > 0 ? Math.round((converted / total) * 100) : 0;

  return (
    <div>
      <TopBar title="Analytics" />
      <div className="px-4 md:px-8 py-6 max-w-4xl mx-auto space-y-6">
        <h1 className="hidden md:block text-2xl font-semibold text-ink">Performance Analytics</h1>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="card p-4">
            <p className="text-2xl font-semibold text-ink">{total}</p>
            <p className="text-xs text-grey-600">Total Leads</p>
          </div>
          <div className="card p-4">
            <p className="text-2xl font-semibold text-ink">{converted}</p>
            <p className="text-xs text-grey-600">Converted</p>
          </div>
          <div className="card p-4">
            <p className="text-2xl font-semibold text-ink">{lost}</p>
            <p className="text-xs text-grey-600">Lost</p>
          </div>
          <div className="card p-4">
            <p className="text-2xl font-semibold text-ink">{conversionRate}%</p>
            <p className="text-xs text-grey-600">Conversion Rate</p>
          </div>
        </div>

        <div className="card p-4">
          <h2 className="text-sm font-semibold text-grey-700 mb-3">Leads by Lead Generator</h2>
          <ul className="space-y-2">
            {byGenerator.map((g) => (
              <li key={g.ownerId} className="flex justify-between text-sm">
                <span className="text-charcoal">{ownerMap[g.ownerId] || "Unknown"}</span>
                <span className="text-grey-600">{g._count}</span>
              </li>
            ))}
            {byGenerator.length === 0 && <p className="text-sm text-grey-500">No data yet.</p>}
          </ul>
        </div>

        <div className="card p-4">
          <h2 className="text-sm font-semibold text-grey-700 mb-3">Leads by Source</h2>
          <ul className="space-y-2">
            {bySource.map((s) => (
              <li key={s.sourceId} className="flex justify-between text-sm">
                <span className="text-charcoal">{sourceMap[s.sourceId!] || "Unknown"}</span>
                <span className="text-grey-600">{s._count}</span>
              </li>
            ))}
            {bySource.length === 0 && <p className="text-sm text-grey-500">No source data yet.</p>}
          </ul>
        </div>
      </div>
    </div>
  );
}
