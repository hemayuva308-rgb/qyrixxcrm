"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { CheckCircle2, Clock, PhoneCall, MessageCircle } from "lucide-react";

type FollowUpItem = {
  id: string;
  date: string;
  method: string;
  notes: string | null;
  status: string;
  lead: { id: string; leadName: string; businessName: string | null; phone: string; whatsapp: string | null };
};

export default function FollowUpsPage() {
  const [items, setItems] = useState<FollowUpItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"today" | "overdue" | "upcoming" | "completed">("today");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/followups?bucket=${tab}`);
    const data = await res.json();
    setItems(data.followUps || []);
    setLoading(false);
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  async function markDone(id: string) {
    await fetch(`/api/followups/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DONE" }),
    });
    load();
  }

  async function snooze(id: string) {
    await fetch(`/api/followups/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "SNOOZE_1H" }),
    });
    load();
  }

  return (
    <div>
      <TopBar title="Follow-ups" />
      <div className="px-4 md:px-8 py-6 max-w-3xl mx-auto space-y-4">
        <div className="hidden md:block">
          <h1 className="text-2xl font-semibold text-ink">Follow-ups</h1>
        </div>

        <div className="flex gap-2 overflow-x-auto">
          {(["today", "overdue", "upcoming", "completed"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap min-h-[36px] border ${
                tab === t ? "bg-ink text-white border-ink" : "bg-white text-charcoal border-grey-300"
              }`}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {loading && <p className="text-sm text-grey-500">Loading…</p>}
        {!loading && items.length === 0 && (
          <div className="card p-8 text-center text-sm text-grey-600">No follow-ups here.</div>
        )}

        <div className="space-y-3">
          {items.map((f) => {
            const whatsappNumber = (f.lead.whatsapp || f.lead.phone).replace(/[^\d+]/g, "");
            return (
              <div key={f.id} className="card p-4">
                <Link href={`/leads/${f.lead.id}`} className="block">
                  <p className="font-medium text-ink">{f.lead.leadName}</p>
                  {f.lead.businessName && <p className="text-sm text-grey-600">{f.lead.businessName}</p>}
                  <p className="text-xs text-grey-500 mt-1">
                    {f.method} · {new Date(f.date).toLocaleString()}
                  </p>
                  {f.notes && <p className="text-xs text-grey-600 mt-1">{f.notes}</p>}
                </Link>
                {f.status === "PENDING" && (
                  <div className="mt-3 flex gap-2 border-t border-grey-100 pt-3">
                    <button
                      onClick={() => markDone(f.id)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-grey-300 py-2 text-xs font-medium min-h-[40px]"
                    >
                      <CheckCircle2 size={14} /> Mark Done
                    </button>
                    <button
                      onClick={() => snooze(f.id)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-grey-300 py-2 text-xs font-medium min-h-[40px]"
                    >
                      <Clock size={14} /> Snooze 1h
                    </button>
                    <a
                      href={`tel:${f.lead.phone}`}
                      className="flex items-center justify-center rounded-lg border border-grey-300 px-3 min-h-[40px]"
                      aria-label="Call"
                    >
                      <PhoneCall size={14} />
                    </a>
                    <a
                      href={`https://wa.me/${whatsappNumber}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center rounded-lg border border-grey-300 px-3 min-h-[40px]"
                      aria-label="WhatsApp"
                    >
                      <MessageCircle size={14} />
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
