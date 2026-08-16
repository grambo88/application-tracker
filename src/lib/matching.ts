import { prisma } from "@/lib/prisma";

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(inc|llc|corp|corporation|ltd|co|company)\b/g, "")
    .trim();
}

/**
 * Finds the best existing application match for a company/role pair using
 * normalized substring comparison. Returns null when nothing is close enough.
 */
export async function findMatchingApplication(
  company: string | null,
  role: string | null
) {
  if (!company) return null;

  const candidates = await prisma.application.findMany({
    where: { status: { not: "WITHDRAWN" } },
    orderBy: { updatedAt: "desc" },
  });

  const normCompany = normalize(company);
  if (!normCompany) return null;

  let best: { app: (typeof candidates)[number]; score: number } | null = null;

  for (const app of candidates) {
    const normAppCompany = normalize(app.company);
    if (!normAppCompany) continue;

    let score = 0;
    if (normAppCompany === normCompany) {
      score = 1;
    } else if (
      normAppCompany.includes(normCompany) ||
      normCompany.includes(normAppCompany)
    ) {
      score = 0.7;
    }

    if (score > 0 && role) {
      const normRole = normalize(role);
      const normAppRole = normalize(app.role);
      if (normRole && normAppRole) {
        if (normAppRole === normRole) score += 0.3;
        else if (normAppRole.includes(normRole) || normRole.includes(normAppRole))
          score += 0.15;
      }
    }

    if (!best || score > best.score) {
      best = { app, score };
    }
  }

  if (best && best.score >= 0.7) return best.app;
  return null;
}
