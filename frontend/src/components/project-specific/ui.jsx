import StatusBadge from '../common/StatusBadge.jsx'
import { initials } from '../../utils/format.js'

export function Card({ title, action, children, className = '' }) {
  return (
    <section className={`rounded-[10px] border border-divider bg-white p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-section-heading font-semibold text-slate-900">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-main-heading font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="text-body text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-[10px] border border-divider bg-white p-5">
      <div className="mb-3 flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary-light text-primary">{Icon && <Icon className="size-4" />}</span>
        <span className="text-body text-muted">{label}</span>
      </div>
      <p className="text-[28px] leading-8 font-semibold text-slate-900">{value}</p>
      {sub && <p className="mt-1 text-label text-muted">{sub}</p>}
    </div>
  )
}

const statusVariant = {
  Scheduled: 'success', 'Checked in': 'info', Confirmed: 'success', 'In progress': 'warning', 'Notes pending': 'warning',
  Completed: 'info', Cancelled: 'error', 'No-show': 'warning', Active: 'success', Resolved: 'neutral',
}
export function StatusPill({ status }) {
  return <StatusBadge label={status} variant={statusVariant[status] ?? 'neutral'} showDot={false} />
}

export function Avatar({ name, className = '' }) {
  return (
    <span className={`flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-label font-semibold text-primary ${className}`}>
      {initials(name)}
    </span>
  )
}

export function TableWrap({ children }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[640px] border-collapse text-left text-body">{children}</table></div>
}
export function Th({ children, className = '' }) {
  return <th className={`bg-table-header px-3 py-2.5 text-label font-medium text-body-text ${className}`}>{children}</th>
}
export function Td({ children, className = '' }) {
  return <td className={`border-b border-divider px-3 py-3 align-middle ${className}`}>{children}</td>
}

export function DetailRow({ label, children }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-3 py-1.5 text-body">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 font-medium text-slate-800">{children}</dd>
    </div>
  )
}

export function ProgressRow({ label, value, color = 'bg-primary' }) {
  return (
    <div className="mb-4">
      <div className="mb-1 flex justify-between text-body"><span>{label}</span><span className="text-muted">{value}%</span></div>
      <div className="h-1.5 w-full rounded-full bg-divider"><div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, value)}%` }} /></div>
    </div>
  )
}
