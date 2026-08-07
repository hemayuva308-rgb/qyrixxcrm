"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Plus,
  CalendarClock,
  BarChart3,
  Settings,
  Handshake,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import type { Role } from "@prisma/client";

const BASE_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/leads/new", label: "Add Lead", icon: Plus },
  { href: "/follow-ups", label: "Follow-ups", icon: CalendarClock },
];

const SALES_ITEMS = [{ href: "/sales/pipeline", label: "Sales Pipeline", icon: Handshake }];
const ADMIN_ITEMS = [
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/users", label: "Users & Roles", icon: ShieldCheck },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  role,
  name,
  email,
}: {
  role: Role;
  name: string;
  email: string;
}) {
  const pathname = usePathname();

  const items = [
    ...BASE_ITEMS,
    ...(["SUPER_ADMIN", "ADMIN", "SALES_MANAGER"].includes(role) ? SALES_ITEMS : []),
    ...(["SUPER_ADMIN", "ADMIN"].includes(role) ? ADMIN_ITEMS : []),
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:border-r md:border-grey-200 md:bg-white md:h-screen md:sticky md:top-0">
      <div className="flex items-center gap-2 px-5 py-5 border-b border-grey-200">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink text-white font-semibold">
          Q
        </div>
        <div>
          <p className="text-sm font-semibold text-ink leading-tight">Quix CRM</p>
          <p className="text-xs text-grey-500">Lead Generator Platform</p>
        </div>
      </div>

      <nav className="flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary">
        {items.map((item) => {
          const active = pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium min-h-[44px] ${
                active ? "bg-ink text-white" : "text-charcoal hover:bg-grey-100"
              }`}
            >
              <Icon size={18} aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-grey-200 px-4 py-4">
        <p className="text-sm font-medium text-ink truncate">{name}</p>
        <p className="text-xs text-grey-500 truncate">{email}</p>
        <p className="text-xs text-grey-500 mt-0.5">{role.replace("_", " ")}</p>
        <button
          onClick={handleLogout}
          className="mt-3 flex items-center gap-2 text-xs font-medium text-grey-600 hover:text-ink min-h-[44px]"
        >
          <LogOut size={14} aria-hidden />
          Sign out
        </button>
      </div>
    </aside>
  );
}
