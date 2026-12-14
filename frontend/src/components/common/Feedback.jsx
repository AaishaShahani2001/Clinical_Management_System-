import {
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  X,
} from "lucide-react";

const feedbackStyles = {
  success: {
    container: "border-success/20 bg-green-50 text-success-strong",
    icon: "text-success",
    Icon: CheckCircle,
  },
  error: {
    container: "border-danger/20 bg-danger-light text-danger-strong",
    icon: "text-danger",
    Icon: AlertCircle,
  },
  warning: {
    container: "border-warning/20 bg-amber-50 text-amber-700",
    icon: "text-warning",
    Icon: AlertTriangle,
  },
};

export function Feedback({
  type = "success",
  title,
  message,
  onClose,
  className = "",
}) {
  const style = feedbackStyles[type] || feedbackStyles.success;
  const Icon = style.Icon;

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`
        flex items-start gap-3 rounded-lg border p-4
        ${style.container}
        ${className}
      `}
    >
      <Icon
        size={20}
        className={`mt-0.5 shrink-0 ${style.icon}`}
        aria-hidden="true"
      />

      <div className="min-w-0 flex-1">
        {title && (
          <h3 className="text-body font-semibold">
            {title}
          </h3>
        )}

        {message && (
          <p className="mt-1 text-body leading-5">
            {message}
          </p>
        )}
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close message"
          className="
            rounded p-1 opacity-70 transition
            hover:bg-black/5 hover:opacity-100
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-primary
          "
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default Feedback;
