/**
 * POST /api/inbound/website
 * Receives everything people submit on the QYRIXX website (enquiries, bookings,
 * domain/support requests, chat questions, studio publish requests) and online
 * payments, and stores them as CRM leads.
 *
 * Security: the website server sends the shared secret in the `x-qyrixx-key`
 * header. Set the same value as INBOUND_SECRET here and CRM_INBOUND_KEY on the
 * website (Vercel → Settings → Environment Variables). Without INBOUND_SECRET
 * the endpoint is switched off.
 */
import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { calculateLeadScore } from "@/lib/scoring";

const LABEL: Record<string, string> = {
  enquiry: "Project enquiry",
  booking: "Call booking",
  domain: "Domain request",
  support: "Support request",
  site: "Website studio publish request",
  chat: "Chat question",
  payment: "Online payment",
};

const s = (max: number) => z.string().trim().max(max).optional().or(z.literal("").transform(() => undefined));
const bodySchema = z.object({
  type: z.enum(["enquiry", "booking", "domain", "support", "site", "chat", "payment"]).default("enquiry"),
  ref: s(40), // CRM lead id, when the customer came from a payment link sent from this CRM
  name: z.string().trim().min(1).max(120),
  email: s(160),
  phone: s(20),
  company: s(120),
  category: s(80),
  service: s(120),
  budget: s(60),
  timeline: s(60),
  message: s(4000),
  domain: s(120),
  siteName: s(120),
  template: s(60),
  date: s(20),
  page: s(200),
  payment: z
    .object({
      id: z.string().trim().min(3).max(80),
      orderId: s(80),
      amount: z.number().positive().max(10_000_000), // rupees
      currency: z.string().trim().max(8).default("INR"),
      purpose: z.string().trim().min(1).max(120),
      status: z.enum(["PAID", "AUTHORIZED", "FAILED", "REFUNDED"]).default("PAID"),
    })
    .optional(),
});

function keyOk(req: NextRequest) {
  const secret = process.env.INBOUND_SECRET;
  const got = req.headers.get("x-qyrixx-key") || "";
  if (!secret) return null;
  const a = Buffer.from(secret), b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

const digits = (p?: string) => (p || "").replace(/\D/g, "").slice(-10);
const inr = (n: number) => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** The person who receives website leads: INBOUND_OWNER_EMAIL, else the first Super Admin, else the first Admin. */
async function defaultOwner() {
  const email = process.env.INBOUND_OWNER_EMAIL;
  if (email) {
    const u = await prisma.user.findFirst({ where: { email, isActive: true } });
    if (u) return u;
  }
  for (const role of ["SUPER_ADMIN", "ADMIN"]) {
    const u = await prisma.user.findFirst({ where: { role, isActive: true }, orderBy: { createdAt: "asc" } });
    if (u) return u;
  }
  return prisma.user.findFirst({ where: { isActive: true }, orderBy: { createdAt: "asc" } });
}

export async function POST(req: NextRequest) {
  const ok = keyOk(req);
  if (ok === null) return NextResponse.json({ error: "Inbound leads are not set up (INBOUND_SECRET missing)." }, { status: 503 });
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Validation failed", issues: parsed.error.flatten() }, { status: 400 });
  const d = parsed.data;

  // Same payment sent twice (retries): answer OK without saving it again.
  if (d.payment) {
    const seen = await prisma.payment.findUnique({ where: { paymentRef: d.payment.id } });
    if (seen) return NextResponse.json({ ok: true, leadId: seen.leadId, duplicate: true });
  }

  const owner = await defaultOwner();
  if (!owner) return NextResponse.json({ error: "No active CRM user to own website leads." }, { status: 500 });

  const label = d.type === "payment" && d.payment ? `${LABEL.payment}: ${d.payment.purpose}` : LABEL[d.type];
  const details = [
    d.service && `Service: ${d.service}`,
    d.category && `Category: ${d.category}`,
    d.budget && `Budget: ${d.budget}`,
    d.timeline && `Timeline: ${d.timeline}`,
    d.domain && `Domain: ${d.domain}`,
    d.siteName && `Studio site: ${d.siteName}${d.template ? ` (${d.template})` : ""}`,
    d.date && `Preferred date: ${d.date}`,
    d.payment && `Paid ${inr(d.payment.amount)} for ${d.payment.purpose} · Razorpay ${d.payment.id} · ${d.payment.status}`,
    d.page && `Page: ${d.page}`,
    d.message && `\n${d.message}`,
  ].filter(Boolean).join("\n");
  const noteText = `[Website · ${label}]\n${details}`;

  // Existing lead? (payment link reference, then phone, then email)
  const phone10 = digits(d.phone);
  let lead =
    (d.ref ? await prisma.lead.findFirst({ where: { id: d.ref, isDeleted: false } }) : null) ||
    (phone10.length === 10 ? await prisma.lead.findFirst({ where: { isDeleted: false, phone: { endsWith: phone10 } }, orderBy: { createdAt: "desc" } }) : null) ||
    (d.email ? await prisma.lead.findFirst({ where: { isDeleted: false, email: { equals: d.email, mode: "insensitive" } }, orderBy: { createdAt: "desc" } }) : null);

  const hot = d.type === "payment" || d.type === "booking";
  let created = false;

  if (lead) {
    await prisma.$transaction([
      prisma.note.create({ data: { leadId: lead.id, userId: owner.id, content: noteText } }),
      prisma.leadActivity.create({ data: { leadId: lead.id, type: "WEBSITE", message: `Website: ${label}` } }),
      ...(hot && lead.priority !== "HOT" ? [prisma.lead.update({ where: { id: lead.id }, data: { priority: "HOT" } })] : []),
    ]);
  } else {
    const source = await prisma.leadSource.upsert({ where: { name: "Website" }, update: {}, create: { name: "Website" } });
    const service = d.service
      ? await prisma.service.findFirst({ where: { name: { equals: d.service, mode: "insensitive" } } })
      : null;
    const priority = hot ? "HOT" : "WARM";
    lead = await prisma.lead.create({
      data: {
        leadName: d.name,
        businessName: d.company || d.siteName || null,
        phone: d.phone || "-",
        whatsapp: d.phone || null,
        email: d.email || null,
        website: d.domain || null,
        requirement: d.message || d.service || label,
        budgetRange: d.budget || null,
        timeline: d.timeline || null,
        priority,
        status: "NEW",
        score: calculateLeadScore({ priority, status: "NEW", createdAt: new Date() }, []),
        sourceId: source.id,
        ownerId: owner.id,
        createdById: owner.id,
        ...(service ? { services: { create: [{ serviceId: service.id }] } } : {}),
        activities: { create: { type: "CREATED", message: `Lead came from the website (${label})` } },
        notes: { create: { userId: owner.id, content: noteText } },
      },
    });
    created = true;
  }

  if (d.payment) {
    const p = d.payment;
    const advance = /advance/i.test(p.purpose);
    await prisma.$transaction([
      prisma.payment.create({
        data: { leadId: lead.id, amount: p.amount, currency: p.currency, purpose: p.purpose, status: p.status, paymentRef: p.id, orderRef: p.orderId || null },
      }),
      prisma.leadActivity.create({ data: { leadId: lead.id, type: "PAYMENT", message: `Payment received: ${inr(p.amount)} (${p.purpose})` } }),
      prisma.lead.update({
        where: { id: lead.id },
        data: {
          priority: "HOT",
          // A paid 50% advance means the customer has said yes.
          ...(advance && p.status === "PAID" ? { status: "CONVERTED", ...(lead.dealValue ? {} : { dealValue: p.amount * 2 }) } : {}),
        },
      }),
    ]);
  }

  // Tell the owner and every admin.
  const admins = await prisma.user.findMany({ where: { isActive: true, role: { in: ["SUPER_ADMIN", "ADMIN"] } }, select: { id: true } });
  const ids = Array.from(new Set([owner.id, lead.ownerId, ...admins.map((a) => a.id)]));
  const title = d.payment ? `Payment ${inr(d.payment.amount)} · ${d.name}` : `${created ? "New" : "Returning"} website lead · ${d.name}`;
  await prisma.notification.createMany({ data: ids.map((userId) => ({ userId, title, message: label })) });

  return NextResponse.json({ ok: true, leadId: lead.id, created });
}
