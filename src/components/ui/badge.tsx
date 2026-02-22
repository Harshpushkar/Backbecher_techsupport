import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: "neutral" | "success" | "warning" | "danger";
}

export function Badge({
  className,
  tone = "neutral",
  ...props
}: BadgeProps) {
  const tones: Record<string, string> = {
    neutral:
      "bg-neutral-100 text-neutral-800 ring-1 ring-neutral-200",
    success:
      "bg-neutral-100 text-neutral-800 ring-1 ring-neutral-200",
    warning:
      "bg-neutral-100 text-neutral-800 ring-1 ring-neutral-200",
    danger:
      "bg-neutral-100 text-neutral-800 ring-1 ring-neutral-200",
  };

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
