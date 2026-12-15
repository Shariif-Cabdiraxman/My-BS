import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type DuoTone = "primary" | "success" | "warning" | "destructive" | "info" | "neutral";

const toneStyles: Record<DuoTone, { wrap: string; icon: string }> = {
  primary: {
    wrap: "bg-primary/10 ring-1 ring-inset ring-primary/15",
    icon: "text-primary",
  },
  success: {
    wrap: "bg-success-subtle ring-1 ring-inset ring-success/20",
    icon: "text-success",
  },
  warning: {
    wrap: "bg-warning-subtle ring-1 ring-inset ring-warning/25",
    icon: "text-warning",
  },
  destructive: {
    wrap: "bg-destructive-subtle ring-1 ring-inset ring-destructive/20",
    icon: "text-destructive",
  },
  info: {
    wrap: "bg-info-subtle ring-1 ring-inset ring-info/20",
    icon: "text-info",
  },
  neutral: {
    wrap: "bg-muted ring-1 ring-inset ring-border",
    icon: "text-foreground/80",
  },
};

interface DuoIconProps {
  icon: LucideIcon;
  tone?: DuoTone;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Dooicons-inspired minimalist duo-tone icon badge.
 * Pairs a crisp stroke icon with a soft semantic tinted layer.
 */
export function DuoIcon({ icon: Icon, tone = "neutral", size = "md", className }: DuoIconProps) {
  const sizes = {
    sm: { wrap: "h-7 w-7 rounded-md", icon: "h-3.5 w-3.5" },
    md: { wrap: "h-9 w-9 rounded-lg", icon: "h-4.5 w-4.5" },
    lg: { wrap: "h-11 w-11 rounded-xl", icon: "h-5 w-5" },
  }[size];

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center transition-colors",
        sizes.wrap,
        toneStyles[tone].wrap,
        className,
      )}
      aria-hidden="true"
    >
      <Icon className={cn(sizes.icon, toneStyles[tone].icon)} strokeWidth={1.85} />
    </span>
  );
}
