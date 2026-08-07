import { prisma } from "@/lib/prisma";

/**
 * Checks phone / email / business name / website against existing,
 * non-deleted leads. Used by both manual lead creation and CSV import.
 */
export async function findPossibleDuplicates(input: {
  phone?: string;
  email?: string;
  businessName?: string;
  website?: string;
}) {
  const orClauses = [];
  if (input.phone) orClauses.push({ phone: input.phone });
  if (input.email) orClauses.push({ email: input.email });
  if (input.businessName)
    orClauses.push({ businessName: { equals: input.businessName } });
  if (input.website) orClauses.push({ website: input.website });

  if (orClauses.length === 0) return [];

  return prisma.lead.findMany({
    where: { isDeleted: false, OR: orClauses },
    select: {
      id: true,
      leadName: true,
      businessName: true,
      phone: true,
      email: true,
      status: true,
      owner: { select: { name: true } },
    },
    take: 5,
  });
}
