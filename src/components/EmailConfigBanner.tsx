"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { MailWarning } from "lucide-react";

export function EmailConfigBanner() {
  const { data } = useSWR<{ configured: boolean }>("/api/sync", fetcher);

  if (!data || data.configured) return null;

  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
      <MailWarning className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="text-sm">
        <p className="font-medium">Your inbox isn&apos;t connected yet</p>
        <p className="mt-0.5 text-amber-700">
          Set <code className="rounded bg-amber-100 px-1 py-0.5">EMAIL_HOST</code>,{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5">EMAIL_USER</code>, and{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5">EMAIL_PASSWORD</code> in your{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5">.env</code> file (see{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5">.env.example</code>) to auto-detect
          application confirmations, interviews, and rejections. You can still track everything
          manually in the meantime.
        </p>
      </div>
    </div>
  );
}
