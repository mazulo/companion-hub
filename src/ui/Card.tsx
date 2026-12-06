import type { HTMLAttributes } from "react";
import { cn } from "./cn.ts";

export type CardTone = "default" | "accent" | "missable" | "missableTint";
type CardTag = "div" | "section" | "article" | "li";

const TONES: Record<CardTone, string> = {
  default: "border-obsidian-700 bg-obsidian-800",
  accent: "border-accent bg-obsidian-800",
  missable: "border-missable/40 bg-obsidian-800",
  missableTint: "border-missable/40 bg-missable/5",
};

export type CardProps = HTMLAttributes<HTMLElement> & {
  as?: CardTag;
  tone?: CardTone;
};

export function Card({ as: Tag = "div", tone = "default", className, ...props }: CardProps) {
  return <Tag className={cn("rounded-2xl border", TONES[tone], className)} {...props} />;
}
