import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { ApplicationStatus, EmailClassification } from "../src/generated/prisma/enums";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
});
const prisma = new PrismaClient({ adapter });

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

interface SeedApp {
  company: string;
  role: string;
  location: string;
  source: string;
  salaryMin?: number;
  salaryMax?: number;
  timeline: { status: ApplicationStatus; daysAgo: number; note?: string }[];
  notes?: string;
  url?: string;
}

const SEED_APPS: SeedApp[] = [
  {
    company: "Nimbus Analytics",
    role: "Senior Frontend Engineer",
    location: "Remote (US)",
    source: "LinkedIn",
    salaryMin: 150000,
    salaryMax: 175000,
    url: "https://example.com/jobs/nimbus-frontend",
    timeline: [
      { status: "APPLIED", daysAgo: 26 },
      { status: "OA", daysAgo: 22, note: "Take-home React exercise, 3 hour limit" },
      { status: "PHONE_SCREEN", daysAgo: 17, note: "30 min call with recruiter" },
      { status: "INTERVIEW", daysAgo: 9, note: "Onsite loop: system design + 2x coding" },
    ],
    notes: "Referred by former coworker Jane. Team works on the billing dashboard.",
  },
  {
    company: "Acme Robotics",
    role: "Full Stack Engineer",
    location: "Austin, TX (Hybrid)",
    source: "Company site",
    salaryMin: 130000,
    salaryMax: 160000,
    timeline: [
      { status: "APPLIED", daysAgo: 20 },
      { status: "REJECTED", daysAgo: 12, note: "Went with a candidate with more robotics experience" },
    ],
  },
  {
    company: "Brightloop",
    role: "Product Engineer",
    location: "Remote",
    source: "AngelList",
    salaryMin: 140000,
    salaryMax: 165000,
    timeline: [
      { status: "APPLIED", daysAgo: 15 },
      { status: "OA", daysAgo: 13 },
      { status: "PHONE_SCREEN", daysAgo: 8 },
      { status: "INTERVIEW", daysAgo: 4 },
      { status: "OFFER", daysAgo: 1, note: "Offer: $155k base + equity, decision by Friday" },
    ],
    notes: "Great culture fit. Waiting to hear back from Nimbus before responding.",
  },
  {
    company: "Ferrovia Systems",
    role: "Backend Engineer",
    location: "New York, NY",
    source: "Indeed",
    timeline: [{ status: "APPLIED", daysAgo: 45 }],
    notes: "No response yet, likely to follow up or consider ghosted soon.",
  },
  {
    company: "Cobalt Health",
    role: "Software Engineer II",
    location: "Remote (US)",
    source: "Referral",
    salaryMin: 145000,
    timeline: [
      { status: "APPLIED", daysAgo: 10 },
      { status: "PHONE_SCREEN", daysAgo: 3, note: "Recruiter screen scheduled" },
    ],
  },
  {
    company: "Driftwood Labs",
    role: "Frontend Engineer",
    location: "Remote",
    source: "LinkedIn",
    timeline: [
      { status: "APPLIED", daysAgo: 6 },
    ],
  },
  {
    company: "Solace Financial",
    role: "Senior Software Engineer",
    location: "Chicago, IL",
    source: "Recruiter outreach",
    timeline: [
      { status: "APPLIED", daysAgo: 33 },
      { status: "INTERVIEW", daysAgo: 25, note: "Panel interview with 3 engineers" },
      { status: "REJECTED", daysAgo: 14, note: "Not moving forward after final round" },
    ],
  },
  {
    company: "Pinecone Robotics",
    role: "Platform Engineer",
    location: "Seattle, WA (Hybrid)",
    source: "Company site",
    timeline: [{ status: "SAVED", daysAgo: 2, note: "Bookmarked, plan to apply this week" }],
  },
];

const SEED_EMAILS: {
  company: string;
  subject: string;
  fromAddress: string;
  fromName: string;
  classification: EmailClassification;
  daysAgo: number;
  snippet: string;
  matchToApp: boolean;
}[] = [
  {
    company: "Vantage Cloud",
    subject: "Thank you for applying to Vantage Cloud",
    fromAddress: "careers@vantagecloud.io",
    fromName: "Vantage Cloud Careers",
    classification: "APPLICATION_CONFIRMATION",
    daysAgo: 2,
    snippet: "Thanks for your interest in the Software Engineer role. We've received your application and will be in touch.",
    matchToApp: false,
  },
  {
    company: "Nimbus Analytics",
    subject: "Next steps in our interview process",
    fromAddress: "recruiting@nimbusanalytics.com",
    fromName: "Nimbus Analytics Recruiting",
    classification: "INTERVIEW_INVITE",
    daysAgo: 9,
    snippet: "We'd like to invite you to an onsite interview loop next week covering system design and coding.",
    matchToApp: true,
  },
  {
    company: "Meridian Data",
    subject: "Your application to Meridian Data",
    fromAddress: "no-reply@ashbyhq.com",
    fromName: "Meridian Data",
    classification: "APPLICATION_CONFIRMATION",
    daysAgo: 5,
    snippet: "We have received your application for the Data Engineer position and will review it shortly.",
    matchToApp: false,
  },
];

async function main() {
  console.log("Seeding demo data...");

  for (const app of SEED_APPS) {
    const finalStatus = app.timeline[app.timeline.length - 1].status;
    const appliedEvent = app.timeline.find((t) => t.status === "APPLIED");

    const created = await prisma.application.create({
      data: {
        company: app.company,
        role: app.role,
        location: app.location,
        source: app.source,
        url: app.url,
        salaryMin: app.salaryMin,
        salaryMax: app.salaryMax,
        notes: app.notes,
        status: finalStatus,
        appliedAt: appliedEvent ? daysAgo(appliedEvent.daysAgo) : null,
        createdAt: daysAgo(app.timeline[0].daysAgo),
      },
    });

    for (const step of app.timeline) {
      await prisma.statusEvent.create({
        data: {
          applicationId: created.id,
          status: step.status,
          note: step.note ?? null,
          occurredAt: daysAgo(step.daysAgo),
        },
      });
    }
  }

  for (const email of SEED_EMAILS) {
    let applicationId: string | null = null;
    if (email.matchToApp) {
      const match = await prisma.application.findFirst({ where: { company: email.company } });
      applicationId = match?.id ?? null;
    }

    await prisma.emailMessage.create({
      data: {
        messageId: `seed-${email.company.toLowerCase().replace(/\s+/g, "-")}-${email.daysAgo}@seed.local`,
        fromAddress: email.fromAddress,
        fromName: email.fromName,
        subject: email.subject,
        snippet: email.snippet,
        receivedAt: daysAgo(email.daysAgo),
        classification: email.classification,
        confidence: 0.8,
        matchedCompany: email.company,
        matchedRole: null,
        applicationId,
        reviewed: Boolean(applicationId),
      },
    });
  }

  console.log(`Seeded ${SEED_APPS.length} applications and ${SEED_EMAILS.length} emails.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
