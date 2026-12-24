// Values stored as plain strings in the database (the Postgres schema keeps them as String;
// see notes in prisma/schema.prisma). `(string & {})` lets DB strings through while keeping
// editor autocomplete for the known values.
import type { Role as KnownRole } from "@/lib/rbac";
export type LeadStatus =
  | "NEW" | "CONTACTED" | "REPLIED" | "INTERESTED" | "FOLLOW_UP" | "QUALIFIED"
  | "HANDOVER_REQUESTED" | "HANDOVER_ACCEPTED" | "SALES_DISCUSSION" | "PROPOSAL_SENT"
  | "NEGOTIATION" | "CONVERTED" | "LOST" | "NOT_INTERESTED" | (string & {});
export type Priority = "HOT" | "WARM" | "COLD" | (string & {});
export type Role = KnownRole | (string & {});
