"use client";

import { useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { RefreshCw, CircleAlert, CheckCircle2 } from "lucide-react";
import { fetcher } from "@/lib/fetcher";
import { formatRelativeTime } from "@/lib/format";
import type { SyncSummary } from "@/lib/types";

interface SyncStatus {
  configured: boolean;
  lastSyncedAt: string | null;
}

export function SyncButton() {
  const { data } = useSWR<SyncStatus>("/api/sync", fetcher, { refreshInterval: 60_000 });
  const { mutate } = useSWRConfig();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  async function handleSync() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: json.error ?? "Sync failed" });
      } else {
        const summary = json.summary as SyncSummary;
        setMessage({
          type: "ok",
          text: `Synced ${summary.fetched} new email${summary.fetched === 1 ? "" : "s"}`,
        });
        mutate("/api/sync");
        mutate("/api/stats");
        mutate((key) => typeof key === "string" && key.startsWith("/api/applications"));
        mutate((key) => typeof key === "string" && key.startsWith("/api/emails"));
      }
    } catch {
      setMessage({ type: "error", text: "Could not reach server" });
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(null), 6000);
    }
  }

  const configured = data?.configured ?? false;

  return (
    <div className="flex items-center gap-2 shrink-0">
      {message && (
        <span
          className={
            "hidden lg:flex items-center gap-1 text-xs font-medium animate-fade-in " +
            (message.type === "ok" ? "text-emerald-600" : "text-rose-600")
          }
        >
          {message.type === "ok" ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : (
            <CircleAlert className="h-3.5 w-3.5" />
          )}
          {message.text}
        </span>
      )}
      <div className="hidden sm:flex flex-col items-end leading-tight">
        <span
          className={
            "text-[11px] font-medium " + (configured ? "text-emerald-600" : "text-amber-600")
          }
        >
          {configured ? "Inbox connected" : "Inbox not connected"}
        </span>
        <span className="text-[11px] text-slate-400">
          {data?.lastSyncedAt
            ? `Synced ${formatRelativeTime(data.lastSyncedAt)}`
            : "Never synced"}
        </span>
      </div>
      <button
        onClick={handleSync}
        disabled={loading || !configured}
        title={configured ? "Fetch new emails" : "Set EMAIL_HOST, EMAIL_USER, EMAIL_PASSWORD to enable"}
        className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        <RefreshCw className={"h-3.5 w-3.5" + (loading ? " animate-spin" : "")} />
        <span className="hidden sm:inline">{loading ? "Syncing…" : "Sync inbox"}</span>
      </button>
    </div>
  );
}
