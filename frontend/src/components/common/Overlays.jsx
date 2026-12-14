
import { useId } from "react";
import { X, AlertTriangle } from "lucide-react";
import Button from "./Button";

// Reusable Modal
export function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = "md",
}) {
  const titleId = useId();

  if (!isOpen) return null;

  const sizes = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${sizes[size] || sizes.md} max-h-[90vh] overflow-y-auto rounded-[10px] bg-white shadow-xl`}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-divider px-6 py-4">
          <h2
            id={titleId}
            className="text-page-title font-semibold text-body-text"
          >
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-muted transition-colors hover:bg-app-background hover:text-body-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="px-6 py-5">
          {children}
        </div>

        {/* Optional Modal Footer */}
        {footer && (
          <div className="flex flex-wrap justify-end gap-3 border-t border-divider px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

// Reusable Confirmation Dialog
export function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirm Action",
  message = "Are you sure you want to continue?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "danger",
  loading = false,
}) {
  const titleId = useId();
  const messageId = useId();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className="w-full max-w-md rounded-[10px] bg-white p-6 shadow-xl"
      >
        {/* Dialog Content */}
        <div className="mb-6 flex items-start gap-4">
          <div className="shrink-0 rounded-full bg-danger-light p-3 text-danger">
            <AlertTriangle size={22} aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-page-title font-semibold text-body-text"
            >
              {title}
            </h2>

            <p
              id={messageId}
              className="mt-2 text-body leading-6 text-muted"
            >
              {message}
            </p>
          </div>
        </div>

        {/* Dialog Actions */}
        <div className="flex flex-wrap justify-end gap-3">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={loading}
          >
            {cancelText}
          </Button>

          <Button
            variant={variant}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}
