import clsx from "clsx";
import { progressColor } from "@/lib/calculations";

interface ProgressBarProps {
  value: number;
  className?: string;
  height?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const heights = { sm: "h-1.5", md: "h-2.5", lg: "h-4" };

export default function ProgressBar({
  value,
  className,
  height = "md",
  showLabel = false,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div className={clsx("w-full", className)}>
      <div
        className={clsx(
          "w-full bg-navy-50 rounded-full overflow-hidden",
          heights[height]
        )}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={clsx(
            "h-full rounded-full transition-all duration-500 ease-out",
            progressColor(clamped)
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs font-medium text-navy-500 mt-1 block">
          {clamped.toFixed(0)}% complete
        </span>
      )}
    </div>
  );
}
