import type { ApplicationStatus } from "@/generated/prisma/enums";
import { STATUS_COLOR, STATUS_DOT, STATUS_LABEL } from "@/lib/statusMeta";
import clsx from "clsx";

export function StatusBadge({
  status,
  className,
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        STATUS_COLOR[status],
        className
      )}
    >
      <span className={clsx("h-1.5 w-1.5 rounded-full", STATUS_DOT[status])} />
      {STATUS_LABEL[status]}
    </span>
  );
}
