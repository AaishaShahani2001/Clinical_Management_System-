import '@fontsource-variable/inter'

const semanticVariants = {
  success: {
    badge: 'border-[#BBF7D0] bg-[#DCFCE7] text-[#15803D]',
    dot: 'bg-[#16A34A]',
  },
  warning: {
    badge: 'border-[#FDE68A] bg-[#FEF3C7] text-[#B45309]',
    dot: 'bg-[#F59E0B]',
  },
  error: {
    badge: 'border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C]',
    dot: 'bg-[#DC2626]',
  },
  info: {
    badge: 'border-[#BFDBFE] bg-[#DBEAFE] text-[#1D4ED8]',
    dot: 'bg-[#2563EB]',
  },
  neutral: {
    badge: 'border-[#E2E8F0] bg-[#F1F5F9] text-[#334155]',
    dot: 'bg-[#64748B]',
  },
}

const statusPresets = {
  active: { label: 'Active', variant: 'success' },
  inactive: { label: 'Inactive', variant: 'neutral' },
  pending: { label: 'Pending', variant: 'warning' },
  approved: { label: 'Approved', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'error' },
  completed: { label: 'Completed', variant: 'info' },
  cancelled: { label: 'Cancelled', variant: 'error' },
  scheduled: { label: 'Scheduled', variant: 'info' },
  'on-leave': { label: 'On Leave', variant: 'warning' },
  'in-progress': { label: 'In Progress', variant: 'info' },
  expired: { label: 'Expired', variant: 'error' },
  confirmed: { label: 'Confirmed', variant: 'success' },
  unpaid: { label: 'Unpaid', variant: 'error' },
  paid: { label: 'Paid', variant: 'success' },
  partial: { label: 'Partial', variant: 'warning' },
  'custom-info': { label: 'Custom Info', variant: 'info' },
}

/**
 * Reusable status badge with configurable label, semantic color, and built-in status presets.
 * status: semantic color ('success' | 'warning' | 'error' | 'info' | 'neutral')
 *         or preset key ('active' | 'inactive' | 'pending' | 'approved' | 'rejected' |
 *         'completed' | 'cancelled' | 'scheduled' | 'on-leave' | 'in-progress' |
 *         'expired' | 'confirmed' | 'unpaid' | 'paid' | 'partial' | 'custom-info')
 * variant: optional semantic color override ('success' | 'warning' | 'error' | 'info' | 'neutral')
 */
export default function StatusBadge({
  label,
  children,
  status = 'neutral',
  variant,
  showDot = true,
  icon,
  className = '',
  ...spanProps
}) {
  const normalizedStatus = typeof status === 'string' ? status.toLowerCase() : 'neutral'
  const preset = statusPresets[normalizedStatus]
  const resolvedVariant = variant ?? preset?.variant ?? normalizedStatus
  const styles = semanticVariants[resolvedVariant] ?? semanticVariants.neutral
  const content = label ?? children ?? preset?.label ?? status

  return (
    <span
      {...spanProps}
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 [font-family:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif] text-[12px] leading-5 font-medium whitespace-nowrap ${styles.badge} ${className}`}
    >
      {icon ? (
        <span aria-hidden="true" className="inline-flex shrink-0 [&_svg]:size-3.5">{icon}</span>
      ) : showDot ? (
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${styles.dot}`} />
      ) : null}
      <span className="truncate">{content}</span>
    </span>
  )
}
