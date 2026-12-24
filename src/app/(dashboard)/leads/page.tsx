"use client";

import { useEffect, useState, useCallback } from "react";
import { TopBar } from "@/components/TopBar";
import { LeadCard } from "@/components/LeadCard";
import { StatusBadge } from "@/components/StatusBadge";
import { PriorityBadge } from "@/components/PriorityBadge";
import Link from "next/link";
import { Search, Plus } from "lucide-react";
import type { Lead } from "@prisma/client";
import type { LeadStatus } from "@/types/enums";

type LeadWithExtras = Lead & { serviceNames: string[]; nextFollowUp: string | null };

const STATUS_OPTIONS: LeadStatus[] = [
  "NEW",
  "CONTACTED",
  "REPLIED",
  "INTERESTED",
  "FOLLOW_UP",
  "QUALIFIED",
  "HANDOVER_REQUESTED",
  "CONVERTED",
  "LOST",
];

export default function LeadsPage() {
  const [leads, setLeads] = useState<LeadWithExtras[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>("");
  const [priority, setPriority] = useState<string>("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    params.set("page", String(page));
    const res = await fetch(`/api/leads?${params.toString()}`);
    const data = await res.json();
    setLeads(data.leads || []);
    setTotalPages(data.pagination?.totalPages || 1);
    setLoading(false);
  }, [query, status, priority, page]);

  useEffect(() => {
    const timer = setTimeout(fetchLeads, 250);
    return () => clearTimeout(timer);
  }, [fetchLeads]);

  async function deleteLead(id: string, name: string) {
    if (!confirm(`Delete lead "${name}"? This cannot be undone from the UI.`)) return;
    setDeletingId(id);
    const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
    setDeletingId(null);
    if (res.ok) {
      fetchLeads();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "Could not delete lead.");
    }
  }

  return (
    <div>
      <TopBar title="Leads" />
      <div className="px-4 md:px-8 py-6 max-w-6xl mx-auto space-y-4">
        <div className="hidden md:flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-ink">Leads</h1>
          <Link href="/leads/new" className="btn-primary inline-flex items-center gap-2">
            <Plus size={16} /> Add Lead
          </Link>
        </div>

        {/* Search & filters */}
        <div className="space-y-2">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-grey-400"
              aria-hidden
            />
            <input
              type="search"
              placeholder="Search name, business, phone, email"
              className="input pl-9"
              value={query}
              onChange={(e) => {
                setPage(1);
                setQuery(e.target.value);
              }}
              aria-label="Search leads"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <select
              className="input w-auto text-xs py-2"
              value={status}
              onChange={(e) => {
                setPage(1);
                setStatus(e.target.value);
              }}
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
            <select
              className="input w-auto text-xs py-2"
              value={priority}
              onChange={(e) => {
                setPage(1);
                setPriority(e.target.value);
              }}
              aria-label="Filter by priority"
            >
              <option value="">All priorities</option>
              <option value="HOT">Hot</option>
              <option value="WARM">Warm</option>
              <option value="COLD">Cold</option>
            </select>
          </div>
        </div>

        {/* Mobile: card list */}
        <div className="md:hidden space-y-3">
          {loading && (
            <>
              {[1, 2, 3].map((i) => (
                <div key={i} className="card p-4 h-32 animate-pulse bg-grey-100" />
              ))}
            </>
          )}
          {!loading && leads.length === 0 && (
            <div className="card p-8 text-center">
              <p className="text-sm text-grey-600">No leads match your filters.</p>
              <Link href="/leads/new" className="btn-primary inline-block mt-3">
                Add your first lead
              </Link>
            </div>
          )}
          {!loading &&
            leads.map((lead) => (
              <LeadCard
                key={lead.id}
                lead={{
                  ...lead,
                  nextFollowUp: lead.nextFollowUp ? new Date(lead.nextFollowUp) : null,
                }}
                onDelete={() => deleteLead(lead.id, lead.leadName)}
              />
            ))}
        </div>

        {/* Desktop: table */}
        <div className="hidden md:block card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-grey-200 text-left text-xs text-grey-600">
                <th className="px-4 py-3 font-medium">Lead</th>
                <th className="px-4 py-3 font-medium">Business</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Priority</th>
                <th className="px-4 py-3 font-medium">Score</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {!loading &&
                leads.map((lead) => (
                  <tr key={lead.id} className="border-b border-grey-100 last:border-0 hover:bg-grey-50">
                    <td className="px-4 py-3">
                      <Link href={`/leads/${lead.id}`} className="font-medium text-ink">
                        {lead.leadName}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-grey-600">{lead.businessName || "—"}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={lead.status} />
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={lead.priority} />
                    </td>
                    <td className="px-4 py-3 text-grey-700">{lead.score}/100</td>
                    <td className="px-4 py-3 text-grey-500">
                      {new Date(lead.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        className="text-xs font-medium text-red-600 hover:text-red-800 disabled:opacity-50"
                        onClick={() => deleteLead(lead.id, lead.leadName)}
                        disabled={deletingId === lead.id}
                      >
                        {deletingId === lead.id ? "Deleting…" : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
              {!loading && leads.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-grey-500">
                    No leads match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              className="btn-secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <span className="text-sm text-grey-600">
              Page {page} of {totalPages}
            </span>
            <button
              className="btn-secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}