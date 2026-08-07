import Link from "next/link";
import { Phone, MessageCircle, Trash2 } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { PriorityBadge } from "./PriorityBadge";
import { scoreLabel } from "@/lib/scoring";
import type { LeadStatus, Priority } from "@prisma/client";

interface LeadCardProps {
  lead: {
    id: string;
    leadName: string;
    businessName: string | null;
    phone: string;
    whatsapp: string | null;
    status: LeadStatus;
    priority: Priority;
    score: number;
    updatedAt: Date;
    serviceNames?: string[];
    nextFollowUp?: Date | null;
  };
  onDelete?: () => void;
}

export function LeadCard({ lead, onDelete }: LeadCardProps) {
  const { emoji } = scoreLabel(lead.score);
  const whatsappNumber = (lead.whatsapp || lead.phone).replace(/[^\d+]/g, "");

  return (
    <div className="card p-4">
      <Link href={`/leads/${lead.id}`} className="block">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-ink truncate">{lead.leadName}</p>
            {lead.businessName && (
              <p className="text-sm text-grey-600 truncate">{lead.businessName}</p>
            )}
          </div>
          <span className="shrink-0 text-xs font-medium text-grey-700 whitespace-nowrap">
            {emoji} {lead.score}/100
          </span>
        </div>

        {lead.serviceNames && lead.serviceNames.length > 0 && (
          <p className="mt-1.5 text-xs text-grey-500 truncate">
            {lead.serviceNames.join(", ")}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <StatusBadge status={lead.status} />
          <PriorityBadge priority={lead.priority} />
        </div>

        <p className="mt-2 text-xs text-grey-500">
          Last activity {new Date(lead.updatedAt).toLocaleDateString()}
          {lead.nextFollowUp && (
            <> · Follow-up {new Date(lead.nextFollowUp).toLocaleDateString()}</>
          )}
        </p>
      </Link>

      <div className="mt-3 flex gap-2 border-t border-grey-100 pt-3">
        <a
          href={`tel:${lead.phone}`}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-grey-300 py-2.5 text-xs font-medium text-charcoal min-h-[44px]"
        >
          <Phone size={14} aria-hidden /> Call
        </a>
        <a
          href={`https://wa.me/${whatsappNumber}`}
          target="_blank"
          rel="noreferrer"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-grey-300 py-2.5 text-xs font-medium text-charcoal min-h-[44px]"
        >
          <MessageCircle size={14} aria-hidden /> WhatsApp
        </a>
        {onDelete && (
          <button
            onClick={onDelete}
            aria-label="Delete lead"
            className="flex items-center justify-center rounded-lg border border-grey-300 px-3 text-red-600 min-h-[44px] min-w-[44px]"
          >
            <Trash2 size={14} aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
