"use client";

import { useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { Mail, Check, Link2, Sparkles } from "lucide-react";
import { fetcher } from "@/lib/fetcher";
import { CLASSIFICATION_LABEL } from "@/lib/statusMeta";
import { formatRelativeTime } from "@/lib/format";
import type { EmailClassification } from "@/generated/prisma/enums";
import type { ApplicationListItem } from "@/lib/clientTypes";

interface EmailItem {
  id: string;
  fromAddress: string;
  fromName: string | null;
  subject: string;
  snippet: string | null;
  receivedAt: string;
  classification: EmailClassification;
  confidence: number;
  matchedCompany: string | null;
  matchedRole: string | null;
  reviewed: boolean;
  applicationId: string | null;
  application: { id: string; company: string; role: string } | null;
}

const CLASSIFICATION_STYLE: Record<EmailClassification, string> = {
  APPLICATION_CONFIRMATION: "bg-blue-50 text-blue-700 border-blue-200",
  OA_ASSESSMENT: "bg-violet-50 text-violet-700 border-violet-200",
  INTERVIEW_INVITE: "bg-amber-50 text-amber-700 border-amber-200",
  REJECTION: "bg-rose-50 text-rose-700 border-rose-200",
  OFFER: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RECRUITER_OUTREACH: "bg-cyan-50 text-cyan-700 border-cyan-200",
  OTHER: "bg-slate-100 text-slate-600 border-slate-200",
  UNKNOWN: "bg-slate-100 text-slate-500 border-slate-200",
};

export function EmailTriageList() {
  const [filter, setFilter] = useState<"needs-review" | "all">("needs-review");
  const { mutate: globalMutate } = useSWRConfig();
  const { data, mutate } = useSWR<{ emails: EmailItem[] }>(
    `/api/emails?filter=${filter}`,
    fetcher
  );
  const { data: appsData } = useSWR<{ applications: ApplicationListItem[] }>(
    "/api/applications?status=ALL",
    fetcher
  );
  const applications = useMemo(() => appsData?.applications ?? [], [appsData]);

  async function linkTo(emailId: string, applicationId: string) {
    await fetch(`/api/emails/${emailId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ applicationId }),
    });
    mutate();
    globalMutate("/api/stats");
    globalMutate((key) => typeof key === "string" && key.startsWith("/api/applications"));
  }

  async function createFromEmail(email: EmailItem) {
    await fetch(`/api/emails/${email.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        createApplication: {
          company: email.matchedCompany ?? "Unknown company",
          role: email.matchedRole ?? "Unknown role",
        },
      }),
    });
    mutate();
    globalMutate("/api/stats");
    globalMutate((key) => typeof key === "string" && key.startsWith("/api/applications"));
  }

  async function markReviewed(emailId: string) {
    await fetch(`/api/emails/${emailId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewed: true }),
    });
    mutate();
    globalMutate("/api/stats");
  }

  const emails = data?.emails ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {(["needs-review", "all"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors " +
              (filter === f ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-800")
            }
          >
            {f === "needs-review" ? "Needs review" : "All emails"}
          </button>
        ))}
      </div>

      {emails.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-400">
          {filter === "needs-review"
            ? "Nothing to review. Sync your inbox to pull in new emails."
            : "No emails synced yet."}
        </div>
      )}

      <ul className="space-y-3">
        {emails.map((email) => (
          <li key={email.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium " +
                      CLASSIFICATION_STYLE[email.classification]
                    }
                  >
                    <Mail className="h-3 w-3" />
                    {CLASSIFICATION_LABEL[email.classification]}
                  </span>
                  {email.application && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                      <Link2 className="h-3 w-3" />
                      Linked: {email.application.company}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-sm font-medium text-slate-900">{email.subject}</p>
                <p className="truncate text-xs text-slate-500">
                  {email.fromName ? `${email.fromName} · ` : ""}
                  {email.fromAddress}
                </p>
                {email.snippet && (
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">{email.snippet}</p>
                )}
              </div>
              <span className="shrink-0 text-xs text-slate-400">
                {formatRelativeTime(email.receivedAt)}
              </span>
            </div>

            {!email.reviewed && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                {email.matchedCompany && (
                  <button
                    onClick={() => createFromEmail(email)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-500"
                  >
                    <Sparkles className="h-3 w-3" />
                    Create &ldquo;{email.matchedCompany}&rdquo; application
                  </button>
                )}
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) linkTo(email.id, e.target.value);
                  }}
                  className="rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="" disabled>
                    Link to existing application…
                  </option>
                  {applications.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.company} — {app.role}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => markReviewed(email.id)}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <Check className="h-3 w-3" />
                  Ignore
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
