"use client";

import { useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import Link from "next/link";
import { Plus, Search, ExternalLink, Trash2, Mail } from "lucide-react";
import { fetcher } from "@/lib/fetcher";
import { STATUS_LABEL, STATUS_ORDER } from "@/lib/statusMeta";
import { StatusBadge } from "@/components/StatusBadge";
import { ApplicationFormModal, type ApplicationFormValues } from "@/components/ApplicationFormModal";
import type { ApplicationListItem } from "@/lib/clientTypes";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { formatDate, formatSalaryRange } from "@/lib/format";

function toPayload(values: ApplicationFormValues) {
  return {
    company: values.company.trim(),
    role: values.role.trim(),
    location: values.location.trim() || null,
    url: values.url.trim() || null,
    source: values.source.trim() || null,
    status: values.status,
    salaryMin: values.salaryMin ? Number(values.salaryMin) : null,
    salaryMax: values.salaryMax ? Number(values.salaryMax) : null,
    notes: values.notes.trim() || null,
  };
}

export function ApplicationsTable() {
  const [status, setStatus] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const { mutate: globalMutate } = useSWRConfig();

  const params = new URLSearchParams();
  if (status !== "ALL") params.set("status", status);
  if (query) params.set("q", query);
  const key = `/api/applications?${params.toString()}`;

  const { data, mutate } = useSWR<{ applications: ApplicationListItem[] }>(key, fetcher);
  const applications = useMemo(() => data?.applications ?? [], [data]);

  async function handleCreate(values: ApplicationFormValues) {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toPayload(values)),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.error?.formErrors?.[0] ?? "Failed to create application");
    }
    mutate();
    globalMutate("/api/stats");
  }

  async function handleStatusChange(app: ApplicationListItem, newStatus: ApplicationStatus) {
    await fetch(`/api/applications/${app.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    mutate();
    globalMutate("/api/stats");
  }

  async function handleDelete(app: ApplicationListItem) {
    if (!confirm(`Delete application to ${app.company}? This can't be undone.`)) return;
    await fetch(`/api/applications/${app.id}`, { method: "DELETE" });
    mutate();
    globalMutate("/api/stats");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search company or role…"
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        >
          <option value="ALL">All statuses</option>
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Add application
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
              <th className="px-4 py-2.5">Company / Role</th>
              <th className="px-4 py-2.5 hidden md:table-cell">Location</th>
              <th className="px-4 py-2.5 hidden lg:table-cell">Salary</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 hidden sm:table-cell">Applied</th>
              <th className="px-4 py-2.5 hidden sm:table-cell">Updated</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => (
              <tr key={app.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link href={`/applications/${app.id}`} className="block">
                    <p className="font-medium text-slate-900">{app.company}</p>
                    <p className="text-xs text-slate-500">{app.role}</p>
                  </Link>
                </td>
                <td className="px-4 py-3 hidden md:table-cell text-slate-600">
                  {app.location ?? "—"}
                </td>
                <td className="px-4 py-3 hidden lg:table-cell text-slate-600">
                  {formatSalaryRange(app.salaryMin, app.salaryMax) ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <select
                    value={app.status}
                    onChange={(e) => handleStatusChange(app, e.target.value as ApplicationStatus)}
                    className="rounded-md border-0 bg-transparent text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    {STATUS_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                  <div className="mt-1">
                    <StatusBadge status={app.status} />
                  </div>
                </td>
                <td className="px-4 py-3 hidden sm:table-cell text-slate-600">
                  {formatDate(app.appliedAt)}
                </td>
                <td className="px-4 py-3 hidden sm:table-cell text-slate-600">
                  {formatDate(app.updatedAt)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1 text-slate-400">
                    {app._count.emails > 0 && (
                      <span className="flex items-center gap-0.5 text-xs" title={`${app._count.emails} linked email(s)`}>
                        <Mail className="h-3.5 w-3.5" />
                        {app._count.emails}
                      </span>
                    )}
                    {app.url && (
                      <a href={app.url} target="_blank" rel="noreferrer" className="rounded p-1 hover:bg-slate-100 hover:text-slate-700">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      onClick={() => handleDelete(app)}
                      className="rounded p-1 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {applications.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-400">
                  No applications match these filters yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <ApplicationFormModal onClose={() => setShowAdd(false)} onSubmit={handleCreate} />
      )}
    </div>
  );
}
