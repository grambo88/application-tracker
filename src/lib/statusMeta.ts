import { ApplicationStatus, EmailClassification } from "@/generated/prisma/enums";

export const STATUS_ORDER: ApplicationStatus[] = [
  "SAVED",
  "APPLIED",
  "OA",
  "PHONE_SCREEN",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
  "GHOSTED",
  "WITHDRAWN",
];

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  SAVED: "Saved",
  APPLIED: "Applied",
  OA: "Assessment",
  PHONE_SCREEN: "Phone Screen",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  REJECTED: "Rejected",
  GHOSTED: "Ghosted",
  WITHDRAWN: "Withdrawn",
};

export const STATUS_COLOR: Record<ApplicationStatus, string> = {
  SAVED: "bg-slate-100 text-slate-700 border-slate-200",
  APPLIED: "bg-blue-50 text-blue-700 border-blue-200",
  OA: "bg-violet-50 text-violet-700 border-violet-200",
  PHONE_SCREEN: "bg-indigo-50 text-indigo-700 border-indigo-200",
  INTERVIEW: "bg-amber-50 text-amber-700 border-amber-200",
  OFFER: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  GHOSTED: "bg-neutral-100 text-neutral-500 border-neutral-200",
  WITHDRAWN: "bg-neutral-100 text-neutral-500 border-neutral-200",
};

export const STATUS_DOT: Record<ApplicationStatus, string> = {
  SAVED: "bg-slate-400",
  APPLIED: "bg-blue-500",
  OA: "bg-violet-500",
  PHONE_SCREEN: "bg-indigo-500",
  INTERVIEW: "bg-amber-500",
  OFFER: "bg-emerald-500",
  REJECTED: "bg-rose-500",
  GHOSTED: "bg-neutral-400",
  WITHDRAWN: "bg-neutral-400",
};

export const CLASSIFICATION_LABEL: Record<EmailClassification, string> = {
  APPLICATION_CONFIRMATION: "Application Confirmation",
  OA_ASSESSMENT: "Assessment / OA",
  INTERVIEW_INVITE: "Interview Invite",
  REJECTION: "Rejection",
  OFFER: "Offer",
  RECRUITER_OUTREACH: "Recruiter Outreach",
  OTHER: "Job-related (Other)",
  UNKNOWN: "Unclassified",
};
