import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn.ts";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "dangerOutline";
export type ButtonSize = "md" | "icon";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-accent font-semibold text-obsidian-950 hover:brightness-105",
  secondary: "bg-obsidian-700 font-medium text-gray-100 hover:bg-obsidian-600",
  outline: "border border-obsidian-600 text-gray-100 hover:bg-obsidian-800",
  ghost: "text-accent hover:bg-obsidian-800",
  danger: "bg-missable font-semibold text-obsidian-950 hover:brightness-105",
  dangerOutline: "border border-missable/50 text-missable hover:bg-missable/10",
};

const SIZES: Record<ButtonSize, string> = {
  md: "min-h-11 rounded-lg px-3 text-sm",
  icon: "size-11 rounded-lg",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({ variant = "secondary", size = "md", type = "button", className, ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
