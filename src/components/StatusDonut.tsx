"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { STATUS_LABEL } from "@/lib/statusMeta";

const COLORS: Record<ApplicationStatus, string> = {
  SAVED: "#94a3b8",
  APPLIED: "#3b82f6",
  OA: "#8b5cf6",
  PHONE_SCREEN: "#6366f1",
  INTERVIEW: "#f59e0b",
  OFFER: "#10b981",
  REJECTED: "#f43f5e",
  GHOSTED: "#a1a1aa",
  WITHDRAWN: "#a1a1aa",
};

export function StatusDonut({ byStatus }: { byStatus: Record<string, number> }) {
  const data = Object.entries(byStatus)
    .filter(([, value]) => value > 0)
    .map(([status, value]) => ({
      name: STATUS_LABEL[status as ApplicationStatus] ?? status,
      value,
      color: COLORS[status as ApplicationStatus] ?? "#94a3b8",
    }));

  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-400">
        No applications yet.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={55}
          outerRadius={85}
          paddingAngle={2}
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} stroke="white" strokeWidth={2} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ borderRadius: 8, borderColor: "#e2e8f0", fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function StatusLegend({ byStatus }: { byStatus: Record<string, number> }) {
  const entries = Object.entries(byStatus).filter(([, value]) => value > 0);
  if (entries.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-2">
      {entries.map(([status, value]) => (
        <div key={status} className="flex items-center gap-1.5 text-xs text-slate-600">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: COLORS[status as ApplicationStatus] ?? "#94a3b8" }}
          />
          <span className="truncate">{STATUS_LABEL[status as ApplicationStatus] ?? status}</span>
          <span className="ml-auto font-medium text-slate-800">{value}</span>
        </div>
      ))}
    </div>
  );
}
