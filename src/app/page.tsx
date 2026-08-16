"use client";

import useSWR from "swr";
import { Briefcase, FileClock, Mail, PartyPopper, TrendingUp, XCircle } from "lucide-react";
import { fetcher } from "@/lib/fetcher";
import { StatCard } from "@/components/StatCard";
import { Card } from "@/components/Card";
import { FunnelChart } from "@/components/FunnelChart";
import { StatusDonut, StatusLegend } from "@/components/StatusDonut";
import { RecentActivity } from "@/components/RecentActivity";
import { formatPercent } from "@/lib/format";
import Link from "next/link";
import { EmailConfigBanner } from "@/components/EmailConfigBanner";
import type { ApplicationStatus } from "@/generated/prisma/enums";

interface StatsResponse {
  total: number;
  byStatus: Record<string, number>;
  funnel: {
    saved: number;
    applied: number;
    oa: number;
    phoneScreen: number;
    interview: number;
    offer: number;
  };
  rates: { interviewRate: number; offerRate: number; responseRate: number };
  staleCount: number;
  needsReviewCount: number;
  recentEvents: Array<{
    id: string;
    status: ApplicationStatus;
    note: string | null;
    occurredAt: string;
    application: { id: string; company: string; role: string };
  }>;
}

export default function OverviewPage() {
  const { data, isLoading } = useSWR<StatsResponse>("/api/stats", fetcher, {
    refreshInterval: 30_000,
  });

  const active =
    (data?.byStatus.APPLIED ?? 0) +
    (data?.byStatus.OA ?? 0) +
    (data?.byStatus.PHONE_SCREEN ?? 0) +
    (data?.byStatus.INTERVIEW ?? 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Overview</h1>
          <p className="text-sm text-slate-500">
            Your job search at a glance, built from manual entries and inbox activity.
          </p>
        </div>
        <Link
          href="/applications"
          className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
        >
          Manage applications
        </Link>
      </div>

      <EmailConfigBanner />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total tracked" value={data?.total ?? (isLoading ? "…" : 0)} icon={Briefcase} accent="indigo" />
        <StatCard label="Active" value={active} icon={FileClock} accent="slate" hint="Awaiting a response" />
        <StatCard label="Interviews" value={data?.funnel.interview ?? 0} icon={TrendingUp} accent="amber" />
        <StatCard label="Offers" value={data?.funnel.offer ?? 0} icon={PartyPopper} accent="emerald" />
        <StatCard label="Rejected" value={data?.byStatus.REJECTED ?? 0} icon={XCircle} accent="rose" />
        <StatCard
          label="Needs review"
          value={data?.needsReviewCount ?? 0}
          icon={Mail}
          accent="slate"
          hint={data?.needsReviewCount ? "Emails to triage" : undefined}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="!p-4">
          <p className="text-xs font-medium text-slate-500">Response rate</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {data ? formatPercent(data.rates.responseRate) : "—"}
          </p>
          <p className="text-[11px] text-slate-400">Applications that got any reply</p>
        </Card>
        <Card className="!p-4">
          <p className="text-xs font-medium text-slate-500">Interview rate</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {data ? formatPercent(data.rates.interviewRate) : "—"}
          </p>
          <p className="text-[11px] text-slate-400">Of applications submitted</p>
        </Card>
        <Card className="!p-4">
          <p className="text-xs font-medium text-slate-500">Stale applications</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{data?.staleCount ?? 0}</p>
          <p className="text-[11px] text-slate-400">No update in 3+ weeks</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Funnel — furthest stage reached" className="lg:col-span-2">
          {data && <FunnelChart funnel={data.funnel} />}
        </Card>
        <Card title="Current status breakdown">
          {data && (
            <>
              <StatusDonut byStatus={data.byStatus} />
              <StatusLegend byStatus={data.byStatus} />
            </>
          )}
        </Card>
      </div>

      <Card title="Recent activity">
        {data && <RecentActivity events={data.recentEvents} />}
      </Card>
    </div>
  );
}
