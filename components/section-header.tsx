import { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function SectionHeader({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
