import { EmailClassification, ApplicationStatus } from "@/generated/prisma/enums";

export interface ClassificationResult {
  classification: EmailClassification;
  confidence: number;
  matchedCompany: string | null;
  matchedRole: string | null;
}

interface KeywordRule {
  classification: EmailClassification;
  weight: number;
  patterns: RegExp[];
}

// Ordered roughly by how decisive the signal is. Rejections/offers are checked
// first since they often also contain "application" language.
const RULES: KeywordRule[] = [
  {
    classification: EmailClassification.OFFER,
    weight: 0.95,
    patterns: [
      /we('| a)re (excited|thrilled|pleased) to (offer|extend)/i,
      /\bformal offer\b/i,
      /\boffer letter\b/i,
      /extend(ing)? (you |an )?offer/i,
      /welcome to the team/i,
    ],
  },
  {
    classification: EmailClassification.REJECTION,
    weight: 0.92,
    patterns: [
      /unfortunately/i,
      /not (moving forward|be moving forward|be proceeding)/i,
      /decided (not )?to (move forward with other|pursue other) candidates/i,
      /will not be (moving|proceeding)/i,
      /have chosen to move forward with other/i,
      /position has been filled/i,
      /pursue other candidates/i,
      /not selected for this (role|position)/i,
      /wish you (the )?best (of luck|in your)/i,
      /we (will not|won't) be (progressing|proceeding)/i,
    ],
  },
  {
    classification: EmailClassification.INTERVIEW_INVITE,
    weight: 0.88,
    patterns: [
      /schedule (an |your )?interview/i,
      /invite you (to|for) an interview/i,
      /interview (with|invitation)/i,
      /would like to (set up|schedule) (a call|some time|an interview)/i,
      /next steps? in (our|the) (hiring|interview) process/i,
      /phone screen/i,
      /video call to discuss/i,
    ],
  },
  {
    classification: EmailClassification.OA_ASSESSMENT,
    weight: 0.85,
    patterns: [
      /online assessment/i,
      /coding (challenge|assessment|test)/i,
      /take[- ]home (assignment|assessment|project|test)/i,
      /complete (this|the following) assessment/i,
      /hackerrank|codesignal|karat\b/i,
    ],
  },
  {
    classification: EmailClassification.APPLICATION_CONFIRMATION,
    weight: 0.75,
    patterns: [
      /thank(s| you) for (applying|your application|your interest)/i,
      /we('| ha)ve received your application/i,
      /your application (has been|was) (received|submitted)/i,
      /application (received|confirmation)/i,
      /confirm(ing|ation) (that )?we('| ha)ve received/i,
    ],
  },
  {
    classification: EmailClassification.RECRUITER_OUTREACH,
    weight: 0.55,
    patterns: [
      /i came across your profile/i,
      /reaching out (to|because)/i,
      /open (role|position|opportunity) (at|with)/i,
      /would you be (open|interested) (to|in)/i,
      /talent (acquisition|partner|team)/i,
    ],
  },
];

const NON_JOB_SENDER_PATTERNS = [
  /no-?reply@(facebook|twitter|instagram|pinterest)/i,
  /newsletter/i,
  /notifications@/i,
];

export function classifyEmail(input: {
  subject: string;
  from: string;
  body: string;
}): ClassificationResult {
  const haystack = `${input.subject}\n${input.body}`;

  let best: { classification: EmailClassification; weight: number } | null = null;

  for (const rule of RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(haystack)) {
        if (!best || rule.weight > best.weight) {
          best = { classification: rule.classification, weight: rule.weight };
        }
        break;
      }
    }
  }

  if (!best) {
    const looksJobRelated = /\bapplication\b|\bposition\b|\brole\b|\bcareers?\b|\bhiring\b/i.test(
      haystack
    );
    return {
      classification: looksJobRelated
        ? EmailClassification.OTHER
        : EmailClassification.UNKNOWN,
      confidence: looksJobRelated ? 0.3 : 0.05,
      matchedCompany: extractCompany(input.from, input.subject),
      matchedRole: extractRole(input.subject),
    };
  }

  const isLikelyNonJob = NON_JOB_SENDER_PATTERNS.some((p) => p.test(input.from));
  const confidence = isLikelyNonJob ? best.weight * 0.3 : best.weight;

  return {
    classification: best.classification,
    confidence,
    matchedCompany: extractCompany(input.from, input.subject),
    matchedRole: extractRole(input.subject),
  };
}

const FREEMAIL_DOMAINS = new Set([
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "icloud.com",
  "aol.com",
  "protonmail.com",
]);

const ATS_SUBDOMAIN_HINTS = [
  "greenhouse",
  "lever",
  "workday",
  "myworkday",
  "ashbyhq",
  "smartrecruiters",
  "icims",
  "jobvite",
  "bamboohr",
  "taleo",
  "successfactors",
];

export function extractCompany(from: string, subject: string): string | null {
  const emailMatch = from.match(/<?([\w.+-]+)@([\w.-]+)>?/);
  if (emailMatch) {
    const domain = emailMatch[2].toLowerCase();
    if (!FREEMAIL_DOMAINS.has(domain)) {
      const parts = domain.split(".");
      // Drop ATS vendor subdomains like "jobs.greenhouse.io" or "boards.ashbyhq.com"
      const relevant = parts.length > 2 && ATS_SUBDOMAIN_HINTS.some((h) => domain.includes(h))
        ? parts.slice(-2)
        : parts.length > 2
          ? parts.slice(-2)
          : parts;
      const root = relevant[0];
      if (root && !ATS_SUBDOMAIN_HINTS.includes(root)) {
        return titleCase(root.replace(/[-_]/g, " "));
      }
    }
  }

  // Fall back to display name, e.g. "Acme Corp Recruiting <no-reply@...>"
  const nameMatch = from.match(/^"?([^"<]+)"?\s*</);
  if (nameMatch) {
    const cleaned = nameMatch[1]
      .replace(/\b(recruiting|careers|talent|hiring|team|hr|no-?reply)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (cleaned.length > 1) return titleCase(cleaned);
  }

  // Fall back to subject, e.g. "Your application to Acme Corp"
  const subjectMatch = subject.match(/(?:at|to|with|from)\s+([A-Z][\w&.,' -]{1,40})\b/);
  if (subjectMatch) return titleCase(subjectMatch[1].trim());

  return null;
}

export function extractRole(subject: string): string | null {
  const patterns = [
    /for the (?:position|role) of ([\w\s/-]{2,60})/i,
    /application for ([\w\s/-]{2,60})(?:\s+at\b|\s+with\b|\s*[-|]|$)/i,
    /^([\w\s/-]{2,60})\s+application\b/i,
    /(?:role|position):\s*([\w\s/-]{2,60})/i,
  ];
  for (const pattern of patterns) {
    const match = subject.match(pattern);
    if (match) return titleCase(match[1].trim());
  }
  return null;
}

function titleCase(input: string): string {
  return input
    .split(/\s+/)
    .map((w) => (w.length > 3 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ")
    .trim();
}

export function classificationToStatus(
  classification: EmailClassification
): ApplicationStatus | null {
  switch (classification) {
    case EmailClassification.APPLICATION_CONFIRMATION:
      return ApplicationStatus.APPLIED;
    case EmailClassification.OA_ASSESSMENT:
      return ApplicationStatus.OA;
    case EmailClassification.INTERVIEW_INVITE:
      return ApplicationStatus.INTERVIEW;
    case EmailClassification.OFFER:
      return ApplicationStatus.OFFER;
    case EmailClassification.REJECTION:
      return ApplicationStatus.REJECTED;
    default:
      return null;
  }
}
