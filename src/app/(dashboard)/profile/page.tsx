import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import Link from "next/link";
import { BarChart3, ShieldCheck, Settings, Handshake } from "lucide-react";
import { LogoutButton } from "@/components/LogoutButton";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div>
      <TopBar title="Profile" />
      <div className="px-4 md:px-8 py-6 max-w-md mx-auto space-y-4">
        <div className="card p-5 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-ink text-white text-lg font-semibold">
            {user.name.charAt(0)}
          </div>
          <p className="font-semibold text-ink">{user.name}</p>
          <p className="text-sm text-grey-600">{user.email}</p>
          <p className="mt-1 badge bg-grey-100 border-grey-300 text-charcoal inline-flex">
            {user.role.replace("_", " ")}
          </p>
        </div>

        <div className="card divide-y divide-grey-100">
          {["SUPER_ADMIN", "ADMIN", "SALES_MANAGER"].includes(user.role) && (
            <Link href="/sales/pipeline" className="flex items-center gap-3 px-4 py-3.5 text-sm text-charcoal min-h-[44px]">
              <Handshake size={18} /> Sales Pipeline
            </Link>
          )}
          {["SUPER_ADMIN", "ADMIN"].includes(user.role) && (
            <>
              <Link href="/admin/analytics" className="flex items-center gap-3 px-4 py-3.5 text-sm text-charcoal min-h-[44px]">
                <BarChart3 size={18} /> Performance Analytics
              </Link>
              <Link href="/admin/users" className="flex items-center gap-3 px-4 py-3.5 text-sm text-charcoal min-h-[44px]">
                <ShieldCheck size={18} /> Users &amp; Roles
              </Link>
              <Link href="/admin/settings" className="flex items-center gap-3 px-4 py-3.5 text-sm text-charcoal min-h-[44px]">
                <Settings size={18} /> Settings
              </Link>
            </>
          )}
        </div>

        <LogoutButton />
      </div>
    </div>
  );
}
