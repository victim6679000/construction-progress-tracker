import clsx from "clsx";
import { HTMLAttributes } from "react";

export default function Card({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx(
        "bg-white rounded-2xl shadow-card border border-navy-50",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
