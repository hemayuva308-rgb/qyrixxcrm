"use client";

import { LogOut } from "lucide-react";

export function LogoutButton() {
  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <button
      onClick={handleLogout}
      className="btn-secondary w-full inline-flex items-center justify-center gap-2"
    >
      <LogOut size={16} /> Sign out
    </button>
  );
}
