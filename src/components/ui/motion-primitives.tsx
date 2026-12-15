import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export const STAGE_EASE = [0.22, 1, 0.36, 1] as const;

export const STAGE_SPRING = {
  type: "spring" as const,
  stiffness: 480,
  damping: 38,
  mass: 0.7,
};

interface StageRevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

export function StageReveal({ children, delay = 0, className }: StageRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay, ease: STAGE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StageCardProps {
  children: ReactNode;
  className?: string;
  neonBorder?: boolean;
}

export function StageCard({ children, className, neonBorder = false }: StageCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card text-card-foreground transition-colors duration-150 hover:border-foreground/20",
        neonBorder && "neon-border-card",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Counts smoothly from 0 up to the target limit on mount with a brisk initial
 * sweep and a slow, organic deceleration over the final `tailAmount` (e.g. $5 or 5%).
 */
export function StageNumber({
  value,
  format,
  className,
  duration = 2100,
  tailAmount = 500,
}: {
  value: number;
  format: (n: number) => string;
  className?: string;
  duration?: number;
  tailAmount?: number;
}) {
  const [display, setDisplay] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      currentRef.current = value;
      setDisplay(value);
      return;
    }

    const start = currentRef.current;
    const diff = value - start;
    if (Math.abs(diff) < 0.01) {
      currentRef.current = value;
      setDisplay(value);
      return;
    }

    const tail = Math.sign(diff) * Math.min(Math.abs(diff) * 0.25, tailAmount);
    const pivot = value - tail;
    const split = 0.45; // 45% time to reach (limit - $5), 55% time to glide through last $5

    let raf = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);

      let next: number;
      if (t < split) {
        const p = t / split;
        const eased = 1 - Math.pow(1 - p, 2.5);
        next = start + (pivot - start) * eased;
      } else {
        const p = (t - split) / (1 - split);
        const eased = 1 - Math.pow(1 - p, 3.2);
        next = pivot + tail * eased;
      }

      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        currentRef.current = value;
        setDisplay(value);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, tailAmount]);

  return <span className={cn("tabular-nums", className)}>{format(display)}</span>;
}
