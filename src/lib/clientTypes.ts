import type { ApplicationStatus } from "@/generated/prisma/enums";

export interface ApplicationListItem {
  id: string;
  company: string;
  role: string;
  location: string | null;
  url: string | null;
  source: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  notes: string | null;
  status: ApplicationStatus;
  appliedAt: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { emails: number };
  events: Array<{ id: string; status: ApplicationStatus; occurredAt: string; note: string | null }>;
}
