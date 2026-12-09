import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes, Ref } from "react";
import { cn } from "@/shared/lib/cn";

export const buttonVariants = cva(
  "press inline-flex select-none items-center justify-center gap-2 border-[3px] border-border font-display text-lg uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none",
  {
    variants: {
      variant: {
        primary: "bg-accent text-accent-fg",
        secondary: "bg-surface text-fg",
        ghost: "bg-transparent text-fg shadow-none! active:translate-0",
        danger: "bg-danger text-danger-fg hatch",
      },
      size: {
        md: "min-h-11 px-4",
        lg: "min-h-14 px-6 text-xl",
      },
      fullWidth: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: { variant: "primary", size: "md", fullWidth: false },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  className,
  variant,
  size,
  fullWidth,
  loading = false,
  disabled,
  type = "button",
  children,
  ref,
  ...props
}: ButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
      {...props}
    >
      {loading && (
        <span
          aria-hidden
          className="size-4 animate-spin border-[3px] border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}
