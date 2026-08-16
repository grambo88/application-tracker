"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface FunnelDatum {
  saved: number;
  applied: number;
  oa: number;
  phoneScreen: number;
  interview: number;
  offer: number;
}

const STAGES: { key: keyof FunnelDatum; label: string; color: string }[] = [
  { key: "applied", label: "Applied", color: "#3b82f6" },
  { key: "oa", label: "Assessment", color: "#8b5cf6" },
  { key: "phoneScreen", label: "Phone Screen", color: "#6366f1" },
  { key: "interview", label: "Interview", color: "#f59e0b" },
  { key: "offer", label: "Offer", color: "#10b981" },
];

export function FunnelChart({ funnel }: { funnel: FunnelDatum }) {
  const data = STAGES.map((stage) => ({
    name: stage.label,
    value: funnel[stage.key],
    color: stage.color,
  }));

  const isEmpty = data.every((d) => d.value === 0);

  if (isEmpty) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-400">
        No applications yet — add one to see your funnel.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
        <CartesianGrid horizontal={false} stroke="#eef2f7" />
        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
        <YAxis
          type="category"
          dataKey="name"
          width={90}
          tick={{ fontSize: 12, fill: "#334155" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: "#f8fafc" }}
          contentStyle={{ borderRadius: 8, borderColor: "#e2e8f0", fontSize: 12 }}
        />
        <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={28}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
