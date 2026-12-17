export function formatDisplayDate(value, withYear = true) {
  if (!value) return '—'
  const isoMatch = /^\d{4}-\d{2}-\d{2}$/.test(String(value))
  const date = isoMatch ? new Date(`${value}T00:00:00`) : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    ...(withYear ? { year: 'numeric' } : {}),
  })
}

export function getStatusBadgeProps(status = '') {
  const normalized = String(status).toLowerCase()
  switch (normalized) {
    case 'checked in':
    case 'checked-in':
      return { status: 'checked-in', variant: 'info', label: 'Checked in' }
    case 'scheduled':
      return { status: 'scheduled', variant: 'info', label: 'Scheduled' }
    case 'confirmed':
      return { status: 'confirmed', variant: 'success', label: 'Confirmed' }
    case 'in progress':
    case 'in-progress':
      return { status: 'in-progress', variant: 'warning', label: 'In progress' }
    case 'notes pending':
    case 'notes-pending':
      return { status: 'notes-pending', variant: 'warning', label: 'Notes pending' }
    case 'completed':
      return { status: 'completed', variant: 'success', label: 'Completed' }
    case 'active':
      return { status: 'active', variant: 'success', label: 'Active' }
    case 'draft':
      return { status: 'draft', variant: 'warning', label: 'Draft' }
    case 'expired':
      return { status: 'expired', variant: 'warning', label: 'Expired' }
    case 'cancelled':
      return { status: 'cancelled', variant: 'error', label: 'Cancelled' }
    case 'no-show':
    case 'no show':
      return { status: 'no-show', variant: 'warning', label: 'No-show' }
    default:
      return { status: 'neutral', variant: 'neutral', label: status || 'Unknown' }
  }
}

export function doctorLastName(name = '') {
  const cleaned = String(name).replace(/^Dr\.\s*/i, '').trim()
  if (!cleaned) return 'Doctor'
  const parts = cleaned.split(/\s+/)
  return parts[parts.length - 1]
}

export function doctorShortName(name = '') {
  const cleaned = String(name).replace(/^Dr\.\s*/i, '').trim()
  if (!cleaned) return 'Doctor'
  const parts = cleaned.split(/\s+/)
  if (parts.length < 2) return `Dr. ${cleaned}`
  return `Dr. ${parts[0][0]}. ${parts.slice(1).join(' ')}`
}

export function getInitials(name = '') {
  return (
    String(name)
      .split(/\s+/)
      .filter((part) => part && part.toLowerCase() !== 'dr.')
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'CC'
  )
}
