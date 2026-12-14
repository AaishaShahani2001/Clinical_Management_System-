import '@fontsource-variable/inter'
import { Download, Eye, LoaderCircle, Pencil, Trash2 } from 'lucide-react'

const actions = {
  view: { icon: Eye, label: 'View', style: 'bg-[#F1F5F9] text-[#1D4ED8] enabled:hover:bg-[#DBEAFE]' },
  edit: { icon: Pencil, label: 'Edit', style: 'bg-[#F1F5F9] text-[#1D4ED8] enabled:hover:bg-[#DBEAFE]' },
  delete: { icon: Trash2, label: 'Delete', style: 'bg-[#FEE2E2] text-[#DC2626] enabled:hover:bg-[#FECACA]' },
  download: { icon: Download, label: 'Download', style: 'bg-[#F1F5F9] text-[#1D4ED8] enabled:hover:bg-[#DBEAFE]' },
}

/** Compact record-level action; label should identify the record when possible. */
export default function ActionButton({
  action = 'view',
  label,
  onClick,
  disabled = false,
  loading = false,
  className = '',
  ...buttonProps
}) {
  const { icon: Icon, label: defaultLabel, style } = actions[action] ?? actions.view
  const accessibleLabel = label || defaultLabel

  return (
    <button
      {...buttonProps}
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-label={accessibleLabel}
      title={accessibleLabel}
      className={`inline-flex size-[36px] shrink-0 items-center justify-center rounded-[6px] [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50 ${style} ${className}`}
    >
      {loading ? (
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
      ) : (
        <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
      )}
    </button>
  )
}
