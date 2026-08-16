import Link from "next/link";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { StatusBadge } from "@/components/StatusBadge";
import { formatRelativeTime } from "@/lib/format";

interface EventItem {
  id: string;
  status: ApplicationStatus;
  note: string | null;
  occurredAt: string;
  application: { id: string; company: string; role: string };
}

export function RecentActivity({ events }: { events: EventItem[] }) {
  if (events.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center text-sm text-slate-400">
        No activity yet. Add an application or sync your inbox to get started.
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {events.map((event) => (
        <li key={event.id} className="flex items-start gap-3">
          <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-400" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/applications/${event.application.id}`}
                className="text-sm font-medium text-slate-800 hover:text-indigo-600 truncate"
              >
                {event.application.company}
              </Link>
              <span className="text-xs text-slate-400 truncate">{event.application.role}</span>
              <StatusBadge status={event.status} />
            </div>
            {event.note && <p className="mt-0.5 text-xs text-slate-500 truncate">{event.note}</p>}
          </div>
          <span className="shrink-0 text-xs text-slate-400">
            {formatRelativeTime(event.occurredAt)}
          </span>
        </li>
      ))}
    </ul>
  );
}
