import type { HTMLAttributes } from "react";
import { cn } from "./cn.ts";

export type BadgeTone = "neutral" | "muted" | "done" | "missable" | "accent";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-obsidian-700 text-gray-300",
  muted: "bg-obsidian-600 text-gray-300",
  done: "bg-emerald-done/20 text-emerald-done",
  missable: "bg-missable/15 font-medium text-missable",
  accent: "bg-accent/15 text-accent",
};

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
  pill?: boolean;
};

export function Badge({ tone = "neutral", pill = false, className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 py-0.5 text-xs",
        pill ? "rounded-full px-2 tabular-nums" : "rounded px-1.5",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
