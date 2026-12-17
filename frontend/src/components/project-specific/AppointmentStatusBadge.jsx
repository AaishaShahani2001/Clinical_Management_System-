import StatusBadge from '../common/StatusBadge.jsx'

/* Presets come from the common StatusBadge; these two have no preset there. */
const variants = { 'Checked In': 'warning', 'No Show': 'neutral' }

export default function AppointmentStatusBadge({ status }) {
  return <StatusBadge status={status} label={status} variant={variants[status]} />
}
