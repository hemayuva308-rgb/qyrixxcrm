import { z } from "zod";

export const leadCreateSchema = z.object({
  // Step 1 — Contact Information
  leadName: z.string().min(2, "Lead name is required"),
  businessName: z.string().optional(),
  jobTitle: z.string().optional(),
  phone: z.string().min(7, "A valid phone number is required"),
  whatsapp: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),

  // Step 2 — Business Information
  businessType: z.string().optional(),
  industry: z.string().optional(),
  location: z.string().optional(),
  website: z.string().optional(),
  instagram: z.string().optional(),
  linkedin: z.string().optional(),
  facebook: z.string().optional(),

  // Step 3 — Service Interest
  serviceIds: z.array(z.string()).min(1, "Select at least one service"),

  // Step 4 — Requirement
  requirement: z.string().optional(),
  painPoint: z.string().optional(),
  expectedSolution: z.string().optional(),
  budgetRange: z.string().optional(),
  timeline: z.string().optional(),
  priority: z.enum(["HOT", "WARM", "COLD"]).default("WARM"),
  notes: z.string().optional(),
});

export type LeadCreateInput = z.infer<typeof leadCreateSchema>;

export const leadStatusUpdateSchema = z.object({
  status: z.enum([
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
  ]),
});

export const followUpCreateSchema = z.object({
  leadId: z.string(),
  date: z.string().min(1, "Date is required"),
  method: z.enum(["CALL", "WHATSAPP", "INSTAGRAM", "EMAIL", "LINKEDIN", "MEETING"]),
  notes: z.string().optional(),
});

export const noteCreateSchema = z.object({
  leadId: z.string(),
  content: z.string().min(1, "Note cannot be empty"),
});

export const handoverRequestSchema = z.object({
  leadId: z.string(),
  conversationSummary: z.string().min(1, "Summary is required"),
});

export const handoverDecisionSchema = z.object({
  handoverId: z.string(),
  decision: z.enum(["ACCEPTED", "REJECTED", "MORE_INFO_REQUESTED"]),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});
export type LeadStatus = z.infer<typeof leadStatusUpdateSchema>["status"];