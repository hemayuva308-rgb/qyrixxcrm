"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Plus, CalendarClock, MoreHorizontal } from "lucide-react";

const ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/leads/new", label: "Add Lead", icon: Plus, primary: true },
  { href: "/follow-ups", label: "Follow-ups", icon: CalendarClock },
  { href: "/profile", label: "More", icon: MoreHorizontal },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-grey-200 bg-white/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "var(--safe-bottom)" }}
    >
      <ul className="flex items-stretch justify-between px-2">
        {ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;

          if (item.primary) {
            return (
              <li key={item.href} className="flex-1 flex justify-center -mt-4">
                <Link
                  href={item.href}
                  aria-label={item.label}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-white shadow-lg active:opacity-80"
                >
                  <Icon size={26} aria-hidden />
                </Link>
              </li>
            );
          }

          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[44px] ${
                  active ? "text-ink" : "text-grey-500"
                }`}
              >
                <Icon size={20} aria-hidden />
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
