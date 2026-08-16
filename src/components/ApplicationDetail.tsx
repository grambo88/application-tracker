"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import useSWR, { useSWRConfig } from "swr";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Mail, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { fetcher } from "@/lib/fetcher";
import { Card } from "@/components/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { STATUS_LABEL, STATUS_ORDER, CLASSIFICATION_LABEL } from "@/lib/statusMeta";
import { formatDate, formatRelativeTime, formatSalaryRange } from "@/lib/format";
import type { ApplicationStatus, EmailClassification } from "@/generated/prisma/enums";
import { ApplicationFormModal, type ApplicationFormValues } from "@/components/ApplicationFormModal";

interface ApplicationDetailData {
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
  events: Array<{ id: string; status: ApplicationStatus; note: string | null; occurredAt: string }>;
  emails: Array<{
    id: string;
    subject: string;
    fromAddress: string;
    receivedAt: string;
    classification: EmailClassification;
    snippet: string | null;
  }>;
}

export function ApplicationDetail({ id }: { id: string }) {
  const router = useRouter();
  const { mutate: globalMutate } = useSWRConfig();
  const { data, mutate } = useSWR<{ application: ApplicationDetailData }>(
    `/api/applications/${id}`,
    fetcher
  );
  const [showEdit, setShowEdit] = useState(false);
  const [eventStatus, setEventStatus] = useState<ApplicationStatus>("APPLIED");
  const [eventNote, setEventNote] = useState("");
  const [submittingEvent, setSubmittingEvent] = useState(false);

  const app = data?.application;

  async function handleAddEvent(e: FormEvent) {
    e.preventDefault();
    setSubmittingEvent(true);
    try {
      await fetch(`/api/applications/${id}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: eventStatus, note: eventNote || null }),
      });
      setEventNote("");
      mutate();
      globalMutate("/api/stats");
    } finally {
      setSubmittingEvent(false);
    }
  }

  async function handleEdit(values: ApplicationFormValues) {
    await fetch(`/api/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company: values.company.trim(),
        role: values.role.trim(),
        location: values.location.trim() || null,
        url: values.url.trim() || null,
        source: values.source.trim() || null,
        salaryMin: values.salaryMin ? Number(values.salaryMin) : null,
        salaryMax: values.salaryMax ? Number(values.salaryMax) : null,
        notes: values.notes.trim() || null,
      }),
    });
    mutate();
    globalMutate("/api/stats");
  }

  async function handleDelete() {
    if (!app) return;
    if (!confirm(`Delete application to ${app.company}? This can't be undone.`)) return;
    await fetch(`/api/applications/${id}`, { method: "DELETE" });
    globalMutate("/api/stats");
    router.push("/applications");
  }

  if (!app) {
    return <div className="py-16 text-center text-sm text-slate-400">Loading…</div>;
  }

  return (
    <div className="space-y-4">
      <Link href="/applications" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" />
        Back to applications
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-slate-900">{app.company}</h1>
            <StatusBadge status={app.status} />
          </div>
          <p className="text-sm text-slate-500">{app.role}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowEdit(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-white px-3 py-1.5 text-sm font-medium text-rose-600 shadow-sm hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-1">
          <Card title="Details">
            <dl className="space-y-2.5 text-sm">
              <Row label="Location" value={app.location ?? "—"} />
              <Row label="Source" value={app.source ?? "—"} />
              <Row label="Salary" value={formatSalaryRange(app.salaryMin, app.salaryMax) ?? "—"} />
              <Row label="Applied" value={formatDate(app.appliedAt)} />
              <Row label="Last update" value={formatRelativeTime(app.updatedAt)} />
              {app.url && (
                <Row
                  label="Posting"
                  value={
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                    >
                      View <ExternalLink className="h-3 w-3" />
                    </a>
                  }
                />
              )}
            </dl>
            {app.notes && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="text-xs font-medium text-slate-500 mb-1">Notes</p>
                <p className="whitespace-pre-wrap text-sm text-slate-700">{app.notes}</p>
              </div>
            )}
          </Card>

          <Card title="Linked emails">
            {app.emails.length === 0 ? (
              <p className="text-sm text-slate-400">No emails linked to this application yet.</p>
            ) : (
              <ul className="space-y-3">
                {app.emails.map((email) => (
                  <li key={email.id} className="border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Mail className="h-3 w-3" />
                      {CLASSIFICATION_LABEL[email.classification]}
                      <span className="ml-auto">{formatRelativeTime(email.receivedAt)}</span>
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-slate-800">{email.subject}</p>
                    <p className="text-xs text-slate-500">{email.fromAddress}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card title="Status timeline">
            <form onSubmit={handleAddEvent} className="mb-4 flex flex-wrap items-end gap-2 rounded-lg bg-slate-50 p-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">New status</label>
                <select
                  value={eventStatus}
                  onChange={(e) => setEventStatus(e.target.value as ApplicationStatus)}
                  className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  {STATUS_ORDER.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[160px]">
                <label className="mb-1 block text-xs font-medium text-slate-600">Note (optional)</label>
                <input
                  value={eventNote}
                  onChange={(e) => setEventNote(e.target.value)}
                  placeholder="Recruiter called, scheduled onsite…"
                  className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={submittingEvent}
                className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
              >
                Log update
              </button>
            </form>

            <ol className="relative space-y-4 border-l border-slate-200 pl-4">
              {app.events.map((event) => (
                <li key={event.id} className="relative">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-500" />
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={event.status} />
                    <span className="text-xs text-slate-400">{formatDate(event.occurredAt)}</span>
                  </div>
                  {event.note && <p className="mt-0.5 text-sm text-slate-600">{event.note}</p>}
                </li>
              ))}
              {app.events.length === 0 && (
                <li className="text-sm text-slate-400">No status history yet.</li>
              )}
            </ol>
          </Card>
        </div>
      </div>

      {showEdit && (
        <ApplicationFormModal
          title="Edit application"
          submitLabel="Save changes"
          initial={{
            company: app.company,
            role: app.role,
            location: app.location ?? "",
            url: app.url ?? "",
            source: app.source ?? "",
            status: app.status,
            salaryMin: app.salaryMin?.toString() ?? "",
            salaryMax: app.salaryMax?.toString() ?? "",
            notes: app.notes ?? "",
          }}
          onClose={() => setShowEdit(false)}
          onSubmit={handleEdit}
        />
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-800">{value}</dd>
    </div>
  );
}
