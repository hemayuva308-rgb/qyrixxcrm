import {
  Circle,
  PhoneCall,
  MessageCircle,
  ThumbsUp,
  CalendarClock,
  BadgeCheck,
  Send,
  CheckCircle2,
  FileText,
  Handshake,
  Trophy,
  XCircle,
  Ban,
} from "lucide-react";
import type { LeadStatus } from "@prisma/client";

const STATUS_META: Record<
  LeadStatus,
  { label: string; icon: React.ElementType; tone: "neutral" | "positive" | "negative" }
> = {
  NEW: { label: "New", icon: Circle, tone: "neutral" },
  CONTACTED: { label: "Contacted", icon: PhoneCall, tone: "neutral" },
  REPLIED: { label: "Replied", icon: MessageCircle, tone: "neutral" },
  INTERESTED: { label: "Interested", icon: ThumbsUp, tone: "positive" },
  FOLLOW_UP: { label: "Follow-up", icon: CalendarClock, tone: "neutral" },
  QUALIFIED: { label: "Qualified", icon: BadgeCheck, tone: "positive" },
  HANDOVER_REQUESTED: { label: "Handover Requested", icon: Send, tone: "neutral" },
  HANDOVER_ACCEPTED: { label: "Handover Accepted", icon: CheckCircle2, tone: "positive" },
  SALES_DISCUSSION: { label: "Sales Discussion", icon: Handshake, tone: "neutral" },
  PROPOSAL_SENT: { label: "Proposal Sent", icon: FileText, tone: "neutral" },
  NEGOTIATION: { label: "Negotiation", icon: Handshake, tone: "neutral" },
  CONVERTED: { label: "Converted", icon: Trophy, tone: "positive" },
  LOST: { label: "Lost", icon: XCircle, tone: "negative" },
  NOT_INTERESTED: { label: "Not Interested", icon: Ban, tone: "negative" },
};

const TONE_CLASSES: Record<string, string> = {
  neutral: "bg-grey-100 text-charcoal border-grey-300",
  positive: "bg-ink text-white border-ink",
  negative: "bg-white text-grey-600 border-grey-300 line-through decoration-grey-400",
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span className={`badge ${TONE_CLASSES[meta.tone]}`}>
      <Icon size={12} aria-hidden />
      {meta.label}
    </span>
  );
}
