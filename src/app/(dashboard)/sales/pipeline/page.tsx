import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TopBar } from "@/components/TopBar";
import { PriorityBadge } from "@/components/PriorityBadge";
import { can } from "@/lib/rbac";
import Link from "next/link";
import { PipelineStageControl } from "@/components/PipelineStageControl";

const STAGES = [
  "ACCEPTED",
  "CONTACTED",
  "MEETING_SCHEDULED",
  "REQUIREMENT_CONFIRMED",
  "PROPOSAL_SENT",
  "NEGOTIATION",
  "WON",
  "LOST",
];

export default async function PipelinePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user.role, "PIPELINE_MANAGE")) redirect("/dashboard");

  const leads = await prisma.lead.findMany({
    where: {
      isDeleted: false,
      status: {
        in: [
          "HANDOVER_ACCEPTED",
          "SALES_DISCUSSION",
          "PROPOSAL_SENT",
          "NEGOTIATION",
          "CONVERTED",
          "LOST",
        ],
      },
    },
    include: { pipeline: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <TopBar title="Sales Pipeline" />
      <div className="px-4 md:px-8 py-6 max-w-4xl mx-auto space-y-4">
        <div className="hidden md:block">
          <h1 className="text-2xl font-semibold text-ink">Sales Pipeline</h1>
          <p className="text-sm text-grey-600">Leads handed over from Lead Generators.</p>
        </div>

        {leads.length === 0 && (
          <div className="card p-8 text-center text-sm text-grey-600">
            No leads in the pipeline yet — accepted handovers will appear here.
          </div>
        )}

        <div className="space-y-3">
          {leads.map((lead) => (
            <div key={lead.id} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link href={`/leads/${lead.id}`} className="font-medium text-ink">
                    {lead.leadName}
                  </Link>
                  {lead.businessName && <p className="text-sm text-grey-600">{lead.businessName}</p>}
                </div>
                <PriorityBadge priority={lead.priority} />
              </div>

              <PipelineStageControl
                leadId={lead.id}
                stage={lead.pipeline?.stage || "ACCEPTED"}
                dealValue={lead.pipeline?.dealValue ?? null}
                closingDate={
                  lead.pipeline?.closingDate
                    ? lead.pipeline.closingDate.toISOString().slice(0, 10)
                    : ""
                }
                stages={STAGES}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
