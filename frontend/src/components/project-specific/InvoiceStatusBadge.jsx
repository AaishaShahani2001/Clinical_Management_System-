import StatusBadge from '../common/StatusBadge.jsx'

/* Semantic colours of the common StatusBadge for each invoice status. */
const variants = { Paid: 'success', 'Partially Paid': 'warning', Unpaid: 'info', Overdue: 'error' }

export default function InvoiceStatusBadge({ status }) {
  return <StatusBadge status={variants[status]} label={status} />
}
