import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TopBar } from "@/components/TopBar";
import { can } from "@/lib/rbac";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user.role, "SETTINGS_MANAGE") && !can(user.role, "USER_MANAGE")) redirect("/dashboard");

  const [territories, services, auditLogs] = await Promise.all([
    prisma.territory.findMany({ include: { _count: { select: { users: true, leads: true } } } }),
    prisma.serviceCategory.findMany({ include: { services: true } }),
    can(user.role, "AUDIT_LOG_VIEW")
      ? prisma.auditLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 20,
          include: { user: { select: { name: true } } },
        })
      : Promise.resolve([]),
  ]);

  return (
    <div>
      <TopBar title="Settings" />
      <div className="px-4 md:px-8 py-6 max-w-3xl mx-auto space-y-6">
        <h1 className="hidden md:block text-2xl font-semibold text-ink">Settings</h1>

        <div className="card p-4">
          <h2 className="text-sm font-semibold text-grey-700 mb-3">Territories</h2>
          <ul className="divide-y divide-grey-100">
            {territories.map((t) => (
              <li key={t.id} className="py-2 flex justify-between text-sm">
                <span className="text-ink">{t.name}</span>
                <span className="text-grey-500">
                  {t._count.users} users · {t._count.leads} leads
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-4">
          <h2 className="text-sm font-semibold text-grey-700 mb-3">Services Catalog</h2>
          <div className="space-y-3">
            {services.map((cat) => (
              <div key={cat.id}>
                <p className="text-xs font-medium text-grey-600 mb-1">{cat.name}</p>
                <p className="text-xs text-grey-500">{cat.services.map((s) => s.name).join(", ")}</p>
              </div>
            ))}
          </div>
        </div>

        {can(user.role, "AUDIT_LOG_VIEW") && (
          <div className="card p-4">
            <h2 className="text-sm font-semibold text-grey-700 mb-3">Audit Log</h2>
            <ul className="space-y-2">
              {auditLogs.map((log) => (
                <li key={log.id} className="text-xs text-grey-600 border-l-2 border-grey-200 pl-3 py-0.5">
                  <p className="text-ink">
                    {log.action} — {log.details}
                  </p>
                  <p className="text-grey-400">
                    {log.user?.name || "System"} · {new Date(log.createdAt).toLocaleString()}
                  </p>
                </li>
              ))}
              {auditLogs.length === 0 && <p className="text-sm text-grey-500">No audit events yet.</p>}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
