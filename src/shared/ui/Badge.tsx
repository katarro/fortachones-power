import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/shared/lib/cn";

const badgeVariants = cva(
  "inline-flex min-h-6 items-center border-2 border-border px-2 font-display text-xs uppercase tracking-widest",
  {
    variants: {
      tone: {
        neutral: "bg-surface-2 text-fg",
        accent: "bg-accent text-accent-fg",
        success: "bg-surface text-success",
        danger: "bg-danger text-danger-fg",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
