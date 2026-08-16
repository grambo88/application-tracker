"use client";

import { useState, type FormEvent } from "react";
import { Modal } from "@/components/Modal";
import { STATUS_LABEL, STATUS_ORDER } from "@/lib/statusMeta";
import type { ApplicationStatus } from "@/generated/prisma/enums";

export interface ApplicationFormValues {
  company: string;
  role: string;
  location: string;
  url: string;
  source: string;
  status: ApplicationStatus;
  salaryMin: string;
  salaryMax: string;
  notes: string;
}

const EMPTY: ApplicationFormValues = {
  company: "",
  role: "",
  location: "",
  url: "",
  source: "",
  status: "APPLIED",
  salaryMin: "",
  salaryMax: "",
  notes: "",
};

const inputClass =
  "w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500";
const labelClass = "mb-1 block text-xs font-medium text-slate-600";

export function ApplicationFormModal({
  initial,
  onClose,
  onSubmit,
  title = "Add application",
  submitLabel = "Add application",
}: {
  initial?: Partial<ApplicationFormValues>;
  onClose: () => void;
  onSubmit: (values: ApplicationFormValues) => Promise<void>;
  title?: string;
  submitLabel?: string;
}) {
  const [values, setValues] = useState<ApplicationFormValues>({ ...EMPTY, ...initial });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof ApplicationFormValues>(key: K, value: ApplicationFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!values.company.trim() || !values.role.trim()) {
      setError("Company and role are required");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(values);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Company *</label>
            <input
              className={inputClass}
              value={values.company}
              onChange={(e) => update("company", e.target.value)}
              placeholder="Acme Corp"
              autoFocus
            />
          </div>
          <div>
            <label className={labelClass}>Role *</label>
            <input
              className={inputClass}
              value={values.role}
              onChange={(e) => update("role", e.target.value)}
              placeholder="Software Engineer"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Location</label>
            <input
              className={inputClass}
              value={values.location}
              onChange={(e) => update("location", e.target.value)}
              placeholder="Remote"
            />
          </div>
          <div>
            <label className={labelClass}>Status</label>
            <select
              className={inputClass}
              value={values.status}
              onChange={(e) => update("status", e.target.value as ApplicationStatus)}
            >
              {STATUS_ORDER.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABEL[status]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Job posting URL</label>
            <input
              className={inputClass}
              value={values.url}
              onChange={(e) => update("url", e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div>
            <label className={labelClass}>Source</label>
            <input
              className={inputClass}
              value={values.source}
              onChange={(e) => update("source", e.target.value)}
              placeholder="LinkedIn, referral, ..."
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Salary min</label>
            <input
              type="number"
              className={inputClass}
              value={values.salaryMin}
              onChange={(e) => update("salaryMin", e.target.value)}
              placeholder="120000"
            />
          </div>
          <div>
            <label className={labelClass}>Salary max</label>
            <input
              type="number"
              className={inputClass}
              value={values.salaryMax}
              onChange={(e) => update("salaryMax", e.target.value)}
              placeholder="150000"
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Notes</label>
          <textarea
            className={inputClass}
            rows={3}
            value={values.notes}
            onChange={(e) => update("notes", e.target.value)}
            placeholder="Referred by Jane, recruiter is..."
          />
        </div>

        {error && <p className="text-xs text-rose-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
          >
            {submitting ? "Saving…" : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
