"use client";

import { useEffect, useState, useCallback } from "react";
import { TopBar } from "@/components/TopBar";

type UserRow = { id: string; name: string; email: string; role: string; isActive: boolean };

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "LEAD_GENERATOR" });
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not create user.");
      return;
    }
    setForm({ name: "", email: "", password: "", role: "LEAD_GENERATOR" });
    setShowForm(false);
    load();
  }

  async function deleteUser(id: string, name: string) {
    if (!confirm(`Delete ${name}? They will lose access immediately.`)) return;
    setDeletingId(id);
    const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    setDeletingId(null);
    if (res.ok) {
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Could not delete user.");
    }
  }

  return (
    <div>
      <TopBar title="Users & Roles" />
      <div className="px-4 md:px-8 py-6 max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="hidden md:block text-2xl font-semibold text-ink">Users &amp; Roles</h1>
          <button className="btn-primary" onClick={() => setShowForm((s) => !s)}>
            {showForm ? "Cancel" : "New User"}
          </button>
        </div>

        {showForm && (
          <form onSubmit={createUser} className="card p-4 space-y-3">
            <input
              className="input"
              placeholder="Full name"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <input
              className="input"
              type="email"
              placeholder="Email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
            <input
              className="input"
              type="password"
              placeholder="Temporary password (min 6 chars)"
              required
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
            <select
              className="input"
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            >
              <option value="LEAD_GENERATOR">Lead Generator</option>
              <option value="SALES_MANAGER">Sales Manager</option>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
            {error && <p className="text-sm text-charcoal">{error}</p>}
            <button className="btn-primary w-full" type="submit">Create User</button>
          </form>
        )}

        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-grey-200 text-left text-xs text-grey-600">
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {!loading &&
                users.map((u) => (
                  <tr key={u.id} className="border-b border-grey-100 last:border-0">
                    <td className="px-4 py-3 text-ink">{u.name}</td>
                    <td className="px-4 py-3 text-grey-600">{u.email}</td>
                    <td className="px-4 py-3 text-grey-600">{u.role.replace("_", " ")}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        className="text-xs font-medium text-red-600 hover:text-red-800 disabled:opacity-50"
                        onClick={() => deleteUser(u.id, u.name)}
                        disabled={deletingId === u.id}
                      >
                        {deletingId === u.id ? "Deleting…" : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {loading && <p className="p-4 text-sm text-grey-500">Loading…</p>}
        </div>
      </div>
    </div>
  );
}