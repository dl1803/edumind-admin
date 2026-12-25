import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "success" | "warning" | "error" | "info" | "neutral";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

const toneMap: Record<BadgeTone, string> = {
  success: "text-emerald-700",
  warning: "text-amber-700",
  error: "text-rose-700",
  info: "text-blue-700",
  neutral: "text-neutral-700",
};

export function Badge({
  tone = "neutral",
  children,
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn("text-sm font-medium", toneMap[tone], className)}
      {...props}
    >
      {children}
    </span>
  );
}

const listTones = {
  success: "bg-success-100 text-success-700",
  warning: "bg-warning-100 text-amber-800",
  error: "bg-error-100 text-error-700",
  info: "bg-info-100 text-blue-800",
  neutral: "bg-neutral-100 text-neutral-700",
};

export function ListBadge({ tone = "neutral", children, className, ...props }: BadgeProps) {
  return (
    <span {...props} className={cn(
      "inline-flex max-w-full items-center justify-center rounded-md px-2 py-1 text-center align-middle text-xs font-medium leading-[18px] [overflow-wrap:anywhere]",
      listTones[tone], className
    )}>
      {children}
    </span>
  );
}
