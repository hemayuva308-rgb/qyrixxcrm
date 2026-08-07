import { Bell, Search } from "lucide-react";

export function TopBar({ title }: { title: string }) {
  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between border-b border-grey-200 bg-white/95 px-4 py-3 backdrop-blur md:hidden"
      style={{ paddingTop: "calc(var(--safe-top) + 0.5rem)" }}
    >
      <h1 className="text-base font-semibold text-ink">{title}</h1>
      <div className="flex items-center gap-1">
        <button
          aria-label="Search"
          className="flex h-11 w-11 items-center justify-center rounded-full text-charcoal active:bg-grey-100"
        >
          <Search size={20} aria-hidden />
        </button>
        <button
          aria-label="Notifications"
          className="flex h-11 w-11 items-center justify-center rounded-full text-charcoal active:bg-grey-100"
        >
          <Bell size={20} aria-hidden />
        </button>
      </div>
    </header>
  );
}
