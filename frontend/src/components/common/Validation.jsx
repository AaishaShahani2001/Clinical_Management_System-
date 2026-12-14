
import { AlertCircle, Info } from "lucide-react";

// Reusable Field Error
export function FieldError({
  children,
  className = "",
}) {
  if (!children) return null;

  return (
    <p
      role="alert"
      className={`
        mt-1.5 flex items-center gap-1.5
        text-label font-medium text-danger
        ${className}
      `}
    >
      <AlertCircle
        size={14}
        className="shrink-0"
        aria-hidden="true"
      />

      <span>{children}</span>
    </p>
  );
}

// Reusable Helper Text
export function HelperText({
  children,
  className = "",
}) {
  if (!children) return null;

  return (
    <p
      className={`
        mt-1.5 flex items-start gap-1.5
        text-label text-muted
        ${className}
      `}
    >
      <Info
        size={14}
        className="mt-0.5 shrink-0"
        aria-hidden="true"
      />

      <span>{children}</span>
    </p>
  );
}
