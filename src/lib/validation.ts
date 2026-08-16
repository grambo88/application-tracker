import { z } from "zod";

export const ApplicationStatusValues = [
  "SAVED",
  "APPLIED",
  "OA",
  "PHONE_SCREEN",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
  "GHOSTED",
  "WITHDRAWN",
] as const;

export const createApplicationSchema = z.object({
  company: z.string().min(1, "Company is required").max(200),
  role: z.string().min(1, "Role is required").max(200),
  location: z.string().max(200).optional().nullable(),
  url: z.string().max(500).optional().nullable(),
  source: z.string().max(100).optional().nullable(),
  salaryMin: z.number().int().nonnegative().optional().nullable(),
  salaryMax: z.number().int().nonnegative().optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
  status: z.enum(ApplicationStatusValues).optional(),
  appliedAt: z.string().datetime().optional().nullable(),
});

export const updateApplicationSchema = createApplicationSchema.partial();

export const createStatusEventSchema = z.object({
  status: z.enum(ApplicationStatusValues),
  note: z.string().max(2000).optional().nullable(),
  occurredAt: z.string().datetime().optional(),
});

export const updateEmailSchema = z.object({
  applicationId: z.string().nullable().optional(),
  reviewed: z.boolean().optional(),
  createApplication: z
    .object({
      company: z.string().min(1),
      role: z.string().min(1),
    })
    .optional(),
});
