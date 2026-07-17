import clsx from "clsx";
import type { ProjectStatus } from "@/types";
import { PROJECT_STATUS_LABELS } from "@/types";

const styles: Record<ProjectStatus, string> = {
  active: "bg-success-50 text-success-600",
  on_hold: "bg-warning-50 text-warning-600",
  completed: "bg-navy-50 text-navy-700",
  cancelled: "bg-danger-50 text-danger-600",
};

export default function StatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold",
        styles[status]
      )}
    >
      {PROJECT_STATUS_LABELS[status]}
    </span>
  );
}
