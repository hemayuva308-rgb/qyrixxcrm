"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { StatusBadge } from "@/components/StatusBadge";
import { PriorityBadge } from "@/components/PriorityBadge";
import { Phone, MessageCircle, Mail, StickyNote, ChevronDown, Send, IndianRupee, Link2 } from "lucide-react";

// Customers pay on the website: /pay?total=…&ref=<lead id>. The payment then lands back on this lead.
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://qyrixx.vercel.app").replace(/\/$/, "");
const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
import { scoreLabel } from "@/lib/scoring";

const STATUS_FLOW = [
  "NEW",
  "CONTACTED",
  "REPLIED",
  "INTERESTED",
  "FOLLOW_UP",
  "QUALIFIED",
  "HANDOVER_REQUESTED",
  "HANDOVER_ACCEPTED",
  "SALES_DISCUSSION",
  "PROPOSAL_SENT",
  "NEGOTIATION",
  "CONVERTED",
  "LOST",
  "NOT_INTERESTED",
];

function Accordion({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="card overflow-hidden">
      <button
        className="flex w-full items-center justify-between px-4 py-3.5 text-left min-h-[44px]"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span className="text-sm font-semibold text-ink">{title}</span>
        <ChevronDown size={16} className={`text-grey-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="px-4 pb-4 space-y-2 text-sm text-grey-700">{children}</div>}
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-grey-500">{label}</span>
      <span className="text-ink text-right">{value}</span>
    </div>
  );
}

/** Builds a "pay 50% advance" link for this customer, using the deal value as the quoted total. */
function PaymentLink({ lead }: { lead: any }) {
  const [total, setTotal] = useState<string>(lead.dealValue ? String(lead.dealValue) : "");
  const [copied, setCopied] = useState(false);
  const n = Number(total);
  const q = new URLSearchParams({ total: String(n || ""), ref: lead.id, name: lead.leadName || "", phone: lead.phone && lead.phone !== "-" ? lead.phone : "", email: lead.email || "" });
  const url = `${SITE_URL}/pay?${q.toString()}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt("Copy this link", url); }
  };
  return (
    <div className="space-y-2">
      <label className="block text-xs text-grey-600">
        Quoted total (₹) — customer pays 50% now
        <input className="input mt-1" inputMode="numeric" value={total} onChange={(e) => setTotal(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="e.g. 40000" />
      </label>
      <div className="flex gap-2">
        <button type="button" className="btn-secondary flex-1 inline-flex items-center justify-center gap-1.5" disabled={!(n >= 1000)} onClick={copy}>
          <Link2 size={15} /> {copied ? "Link copied" : n >= 1000 ? `Copy payment link (${inr(Math.round(n / 2))})` : "Enter at least ₹1,000"}
        </button>
        {n >= 1000 && lead.phone && lead.phone !== "-" && (
          <a className="btn-secondary px-3 inline-flex items-center justify-center" target="_blank" rel="noreferrer" aria-label="Send link on WhatsApp"
            href={`https://wa.me/${(lead.whatsapp || lead.phone).replace(/\D/g, "").replace(/^(\d{10})$/, "91$1")}?text=${encodeURIComponent(`Hi ${lead.leadName}, here is the secure link to pay the 50% advance (${inr(Math.round(n / 2))}) for your project with QYRIXX: ${url}`)}`}>
            <MessageCircle size={15} />
          </a>
        )}
      </div>
    </div>
  );
}

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const [lead, setLead] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [noteText, setNoteText] = useState("");
  const [followUpForm, setFollowUpForm] = useState({ date: "", method: "CALL", notes: "" });
  const [handoverSummary, setHandoverSummary] = useState("");
  const [showHandoverForm, setShowHandoverForm] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const fetchLead = useCallback(async () => {
    const res = await fetch(`/api/leads/${params.id}`);
    const data = await res.json();
    setLead(data.lead);
    setLoading(false);
  }, [params.id]);

  useEffect(() => {
    fetchLead();
  }, [fetchLead]);

  async function updateStatus(status: string) {
    const res = await fetch(`/api/leads/${params.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setMessage("Status updated.");
      fetchLead();
    }
  }

  async function addNote() {
    if (!noteText.trim()) return;
    const res = await fetch(`/api/leads/${params.id}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: noteText }),
    });
    if (res.ok) {
      setNoteText("");
      fetchLead();
    }
  }

  async function addFollowUp() {
    if (!followUpForm.date) return;
    const res = await fetch(`/api/leads/${params.id}/followups`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(followUpForm),
    });
    if (res.ok) {
      setFollowUpForm({ date: "", method: "CALL", notes: "" });
      fetchLead();
    }
  }

  async function requestHandover() {
    if (!handoverSummary.trim()) return;
    const res = await fetch(`/api/leads/${params.id}/handover`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationSummary: handoverSummary }),
    });
    const data = await res.json();
    if (res.ok) {
      setShowHandoverForm(false);
      setMessage("Handover requested. Sales Manager notified.");
      fetchLead();
    } else {
      setMessage(data.error || "Could not request handover.");
    }
  }

  if (loading) {
    return (
      <div>
        <TopBar title="Lead" />
        <div className="px-4 py-6 space-y-3">
          <div className="h-24 bg-grey-100 rounded-2xl animate-pulse" />
          <div className="h-40 bg-grey-100 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div>
        <TopBar title="Lead" />
        <p className="p-6 text-sm text-grey-600">Lead not found.</p>
      </div>
    );
  }

  const { label, emoji } = scoreLabel(lead.score);
  const whatsappNumber = (lead.whatsapp || lead.phone).replace(/[^\d+]/g, "");

  return (
    <div className="pb-28">
      <TopBar title={lead.leadName} />
      <div className="px-4 md:px-8 py-6 max-w-3xl mx-auto space-y-4">
        {message && (
          <p className="text-sm bg-grey-100 border border-grey-300 rounded-lg px-3 py-2 text-charcoal">
            {message}
          </p>
        )}

        {/* Header */}
        <div className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-lg font-semibold text-ink">{lead.leadName}</h1>
              {lead.businessName && <p className="text-sm text-grey-600">{lead.businessName}</p>}
            </div>
            <span className="text-sm font-medium text-grey-700 whitespace-nowrap">
              {emoji} {lead.score}/100 · {label}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={lead.status} />
            <PriorityBadge priority={lead.priority} />
          </div>

          {/* Status change */}
          <div className="mt-3">
            <label className="label" htmlFor="status-select">Update Status</label>
            <select
              id="status-select"
              className="input"
              value={lead.status}
              onChange={(e) => updateStatus(e.target.value)}
            >
              {STATUS_FLOW.map((s) => (
                <option key={s} value={s}>{s.replace("_", " ")}</option>
              ))}
            </select>
          </div>

          {lead.status === "QUALIFIED" && (
            <div className="mt-3">
              {!showHandoverForm ? (
                <button className="btn-primary w-full" onClick={() => setShowHandoverForm(true)}>
                  Request Sales Handover
                </button>
              ) : (
                <div className="space-y-2">
                  <textarea
                    className="input"
                    rows={3}
                    placeholder="Conversation summary for the Sales Manager…"
                    value={handoverSummary}
                    onChange={(e) => setHandoverSummary(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <button className="btn-secondary flex-1" onClick={() => setShowHandoverForm(false)}>
                      Cancel
                    </button>
                    <button className="btn-primary flex-1" onClick={requestHandover}>
                      Submit
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Accordions */}
        <Accordion title="Contact Information" defaultOpen>
          <Row label="Phone" value={lead.phone} />
          <Row label="WhatsApp" value={lead.whatsapp} />
          <Row label="Email" value={lead.email} />
          <Row label="Job Title" value={lead.jobTitle} />
        </Accordion>

        <Accordion title="Business Information">
          <Row label="Business Type" value={lead.businessType} />
          <Row label="Industry" value={lead.industry} />
          <Row label="Location" value={lead.location} />
          <Row label="Website" value={lead.website} />
          <Row label="Instagram" value={lead.instagram} />
          <Row label="LinkedIn" value={lead.linkedin} />
          <Row label="Facebook" value={lead.facebook} />
        </Accordion>

        <Accordion title="Interested Services">
          <div className="flex flex-wrap gap-1.5">
            {lead.services?.map((s: any) => (
              <span key={s.id} className="badge bg-grey-100 text-charcoal border-grey-300">
                {s.service.name}
              </span>
            ))}
          </div>
        </Accordion>

        <Accordion title="Requirement">
          <Row label="Requirement" value={lead.requirement} />
          <Row label="Pain Point" value={lead.painPoint} />
          <Row label="Expected Solution" value={lead.expectedSolution} />
          <Row label="Budget" value={lead.budgetRange} />
          <Row label="Timeline" value={lead.timeline} />
        </Accordion>

        <Accordion title={`Follow-ups (${lead.followUps?.length ?? 0})`}>
          <div className="space-y-2 mb-3">
            <input
              type="datetime-local"
              className="input"
              value={followUpForm.date}
              onChange={(e) => setFollowUpForm((f) => ({ ...f, date: e.target.value }))}
            />
            <select
              className="input"
              value={followUpForm.method}
              onChange={(e) => setFollowUpForm((f) => ({ ...f, method: e.target.value }))}
            >
              {["CALL", "WHATSAPP", "INSTAGRAM", "EMAIL", "LINKEDIN", "MEETING"].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <input
              className="input"
              placeholder="Notes (optional)"
              value={followUpForm.notes}
              onChange={(e) => setFollowUpForm((f) => ({ ...f, notes: e.target.value }))}
            />
            <button className="btn-primary w-full" onClick={addFollowUp}>Schedule Follow-up</button>
          </div>
          <ul className="space-y-2">
            {lead.followUps?.map((f: any) => (
              <li key={f.id} className="border border-grey-200 rounded-lg p-2.5 text-xs">
                <p className="font-medium text-ink">{f.method} · {new Date(f.date).toLocaleString()}</p>
                {f.notes && <p className="text-grey-600 mt-0.5">{f.notes}</p>}
                <p className="text-grey-400 mt-0.5">Status: {f.status}</p>
              </li>
            ))}
          </ul>
        </Accordion>

        <Accordion title={`Payments (${lead.payments?.length ?? 0})`} defaultOpen={(lead.payments?.length ?? 0) > 0}>
          <PaymentLink lead={lead} />
          <ul className="space-y-2 mt-3">
            {lead.payments?.map((p: any) => (
              <li key={p.id} className="border border-grey-200 rounded-lg p-2.5 text-xs flex items-start gap-2">
                <IndianRupee size={14} className="mt-0.5 text-green-700" aria-hidden />
                <div className="flex-1">
                  <p className="text-ink font-semibold">{inr(p.amount)} · {p.purpose}</p>
                  <p className="text-grey-500 mt-0.5">{p.status} · {p.provider} {p.paymentRef} · {new Date(p.createdAt).toLocaleString()}</p>
                </div>
              </li>
            ))}
            {!lead.payments?.length && <li className="text-xs text-grey-500">No online payments yet.</li>}
          </ul>
          {lead.payments?.length > 0 && (
            <p className="text-xs text-grey-600 mt-2">
              Total paid: <b>{inr(lead.payments.filter((p: any) => p.status === "PAID").reduce((t: number, p: any) => t + p.amount, 0))}</b>
            </p>
          )}
        </Accordion>

        <Accordion title={`Notes (${lead.notes?.length ?? 0})`}>
          <div className="flex gap-2 mb-3">
            <input
              className="input"
              placeholder="Add a note…"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
            />
            <button className="btn-secondary px-3" onClick={addNote} aria-label="Add note">
              <Send size={16} />
            </button>
          </div>
          <ul className="space-y-2">
            {lead.notes?.map((n: any) => (
              <li key={n.id} className="border border-grey-200 rounded-lg p-2.5 text-xs">
                <p className="text-ink">{n.content}</p>
                <p className="text-grey-400 mt-1">{n.user?.name} · {new Date(n.createdAt).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        </Accordion>

        <Accordion title="Activity Timeline">
          <ul className="space-y-2">
            {lead.activities?.map((a: any) => (
              <li key={a.id} className="text-xs text-grey-600 border-l-2 border-grey-200 pl-3 py-0.5">
                <p className="text-ink">{a.message}</p>
                <p className="text-grey-400">{new Date(a.createdAt).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        </Accordion>
      </div>

      {/* Sticky quick actions */}
      <div
        className="fixed bottom-16 md:bottom-0 left-0 right-0 md:left-64 border-t border-grey-200 bg-white/95 backdrop-blur px-4 py-3 flex gap-2 z-30"
        style={{ paddingBottom: "calc(var(--safe-bottom))" }}
      >
        <a href={`tel:${lead.phone}`} className="flex flex-1 flex-col items-center gap-1 text-xs text-charcoal min-h-[44px] justify-center">
          <Phone size={18} /> Call
        </a>
        <a
          href={`https://wa.me/${whatsappNumber}`}
          target="_blank"
          rel="noreferrer"
          className="flex flex-1 flex-col items-center gap-1 text-xs text-charcoal min-h-[44px] justify-center"
        >
          <MessageCircle size={18} /> WhatsApp
        </a>
        {lead.email && (
          <a href={`mailto:${lead.email}`} className="flex flex-1 flex-col items-center gap-1 text-xs text-charcoal min-h-[44px] justify-center">
            <Mail size={18} /> Email
          </a>
        )}
        <button
          onClick={() => document.getElementById("status-select")?.scrollIntoView({ behavior: "smooth" })}
          className="flex flex-1 flex-col items-center gap-1 text-xs text-charcoal min-h-[44px] justify-center"
        >
          <StickyNote size={18} /> Note
        </button>
      </div>
    </div>
  );
}
