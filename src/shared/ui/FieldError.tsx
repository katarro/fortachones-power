import { cn } from "@/shared/lib/cn";

export function FieldError({
  id,
  children,
  className,
}: {
  id?: string;
  children?: string;
  className?: string;
}) {
  if (!children) return null;
  return (
    <p
      id={id}
      role="alert"
      className={cn("flex items-start gap-2 text-sm font-bold text-danger", className)}
    >
      <span aria-hidden className="font-display">
        !
      </span>
      {children}
    </p>
  );
}
