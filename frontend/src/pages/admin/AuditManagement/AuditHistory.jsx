import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Download,
  Eye,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldAlert,
  X,
} from 'lucide-react'
import Button from '../../../components/common/Button.jsx'
import DateRangePicker from '../../../components/common/DateRangePicker.jsx'
import EmptyState from '../../../components/common/EmptyState.jsx'
import Pagination from '../../../components/common/Pagination.jsx'
import SearchBar from '../../../components/common/SearchBar.jsx'
import Select from '../../../components/common/Select.jsx'
import StatusBadge from '../../../components/common/StatusBadge.jsx'
import { userInitials } from '../../../features/user-management/mockUsers.js'
import { useUserManagement } from '../../../features/user-management/useUserManagement.js'
import {
  AUDIT_STATUSES,
  formatAuditDate,
  formatAuditFullDate,
} from '../../../features/audit-management/data/mockAuditLogs.js'
import { fetchAuditHistory, optionList, rangeToDates } from '../../../services/auditService.js'

const rangeOptions = [
  { value: '7', label: 'Past 7 days' },
  { value: '30', label: 'Past 30 days' },
  { value: 'all', label: 'All dates' },
  { value: 'custom', label: 'Custom range' },
]

const streamOptions = [
  { value: 'admin', label: 'Clinic Admin' },
  { value: 'operations', label: 'Operations' },
  { value: 'records', label: 'Records / Patient' },
  { value: 'warnings', label: 'Warnings' },
  { value: 'failed', label: 'Failed Access' },
]

const statusStyle = {
  [AUDIT_STATUSES.SUCCESS]: { label: 'Successful', variant: 'success' },
  [AUDIT_STATUSES.FAILED]: { label: 'Failed', variant: 'error' },
  [AUDIT_STATUSES.WARNING]: { label: 'Warning', variant: 'warning' },
}

function recordStream(record) {
  if (record.status === AUDIT_STATUSES.FAILED) return 'failed'
  if (record.status === AUDIT_STATUSES.WARNING) return 'warnings'
  if (record.module === 'Patient Management') return 'records'
  if (record.module === 'Clinic Settings' || record.module === 'Audit Logs') return 'operations'
  return 'admin'
}

function rangeCaption(range, customStart, customEnd) {
  if (range === 'all') return 'All dates'
  if (range === 'custom') {
    if (!customStart && !customEnd) return 'Custom range'
    return `${customStart || 'Start'} – ${customEnd || 'End'}`
  }
  const days = range === '30' ? 29 : 6
  const end = new Date()
  const start = new Date()
  start.setDate(end.getDate() - days)
  const format = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return `Past ${range === '30' ? 30 : 7} days (${format(start)} – ${format(end)})`
}

function exportAudit(records) {
  const headers = ['Audit ID', 'Actor', 'Role', 'Action', 'Module', 'Resource', 'Description', 'Date', 'Time', 'IP address', 'Status']
  const lines = records.map((record) => [
    record.id,
    record.actor,
    record.role,
    record.action,
    record.module,
    record.resource,
    record.description,
    record.date,
    record.time,
    record.ip,
    record.status,
  ].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
  const blob = new Blob([[headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'audit-history.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function groupByDate(records) {
  const groups = []
  records.forEach((record) => {
    const current = groups[groups.length - 1]
    if (!current || current.date !== record.date) groups.push({ date: record.date, items: [record] })
    else current.items.push(record)
  })
  return groups
}

function eventIcon(record) {
  if (record.status === AUDIT_STATUSES.FAILED || record.status === AUDIT_STATUSES.WARNING) return AlertTriangle
  if (record.action.toLowerCase().includes('view')) return Eye
  return Shield
}

function AuditHistory() {
  const navigate = useNavigate()
  const { users } = useUserManagement()
  const [query, setQuery] = useState('')
  const [actor, setActor] = useState('')
  const [role, setRole] = useState('')
  const [moduleName, setModuleName] = useState('')
  const [stream, setStream] = useState('')
  const [range, setRange] = useState('7')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [panelOpen, setPanelOpen] = useState(true)
  const [page, setPage] = useState(1)
  const [records, setRecords] = useState([])
  const [filterOptions, setFilterOptions] = useState({ actors: [], roles: [], modules: [] })
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchAuditHistory({
      search: query.trim() || undefined,
      actor: actor || undefined,
      role: role || undefined,
      module: moduleName || undefined,
      page,
      limit: 50,
      ...rangeToDates(range, customStart, customEnd),
    }).then((result) => {
      if (cancelled) return
      setRecords(result.records)
      setFilterOptions(result.filters)
      setPagination(result.pagination)
      setError(result.ok ? '' : result.message)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [query, actor, role, moduleName, range, customStart, customEnd, page, reloadKey])

  useEffect(() => {
    setPage(1)
  }, [query, actor, role, moduleName, range, customStart, customEnd])

  const actorOptions = useMemo(() => optionList(filterOptions.actors), [filterOptions.actors])
  const roleOptions = useMemo(() => optionList(filterOptions.roles), [filterOptions.roles])
  const moduleOptions = useMemo(() => optionList(filterOptions.modules), [filterOptions.modules])

  const filtered = useMemo(
    () => records.filter((record) => !stream || recordStream(record) === stream),
    [records, stream],
  )

  const successCount = filtered.filter((record) => record.status === AUDIT_STATUSES.SUCCESS).length
  const failedCount = filtered.filter((record) => record.status === AUDIT_STATUSES.FAILED).length
  const warningCount = filtered.filter((record) => record.status === AUDIT_STATUSES.WARNING).length
  const successRate = filtered.length ? Math.round((successCount / filtered.length) * 100) : 0
  const groups = groupByDate(filtered)
  const selected = panelOpen ? filtered.find((record) => record.id === selectedId) || filtered[0] || null : null
  const filtersActive = Boolean(query || actor || role || moduleName || stream || range !== '7' || customStart || customEnd)

  const focusActor = actor || filtered[0]?.actor || 'All users'
  const focusRecords = filtered.filter((record) => record.actor === focusActor)
  const focusRole = role || focusRecords[0]?.role || '—'
  const directoryUser = users.find((user) => user.name === focusActor)
  const focusIp = focusRecords[0]?.ip || '—'

  function resetFilters() {
    setQuery('')
    setActor('')
    setRole('')
    setModuleName('')
    setStream('')
    setRange('7')
    setCustomStart('')
    setCustomEnd('')
    setPage(1)
  }

  function openProfile() {
    if (directoryUser) navigate(`/admin/users/${directoryUser.id}`)
    else navigate('/admin/users')
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">
            Administration
            <span className="px-1.5">/</span>
            <span className="text-primary">Activity History</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="text-main-heading font-semibold text-body-text">Activity History</h1>
            <span className="rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-semibold tracking-[0.04em] text-success uppercase">
              Live audit trail
            </span>
          </div>
          <p className="mt-1 max-w-3xl text-body leading-6 text-muted">
            Review user-specific activities, access patterns and chronological system interactions across clinical modules.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<RefreshCw />} onClick={() => setReloadKey((current) => current + 1)}>Refresh Activities</Button>
          <Button icon={<Download />} onClick={async () => {
            const result = await fetchAuditHistory({
              search: query.trim() || undefined,
              actor: actor || undefined,
              role: role || undefined,
              module: moduleName || undefined,
              page: 1,
              limit: 100,
              ...rangeToDates(range, customStart, customEnd),
            })
            exportAudit(result.records.filter((record) => !stream || recordStream(record) === stream))
          }}>Export Trail</Button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
          <div className="min-w-0 flex-1">
            <SearchBar
              value={query}
              onChange={setQuery}
              label="Search audit history"
              placeholder="Search by name, action, or audit ID..."
            />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:flex">
            <Select aria-label="Filter by user" value={actor} onChange={setActor} placeholder="All users" options={actorOptions} className="xl:w-52" />
            <Select aria-label="Filter by role" value={role} onChange={setRole} placeholder="All roles" options={roleOptions} className="xl:w-48" />
            <Select aria-label="Filter by access area" value={moduleName} onChange={setModuleName} placeholder="Role & Access" options={moduleOptions} className="xl:w-44" />
          </div>
          <Button variant="secondary" icon={<RotateCcw />} onClick={resetFilters}>Reset</Button>
        </div>

        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Active criteria</span>
            <CriteriaChip label={`User: ${actor || 'All users'}`} onClear={actor ? () => setActor('') : undefined} />
            <CriteriaChip label={`Role: ${role || 'All roles'}`} onClear={role ? () => setRole('') : undefined} />
            <CriteriaChip label={`Module: ${moduleName || 'All access'}`} onClear={moduleName ? () => setModuleName('') : undefined} />
          </div>
          <div className="w-full lg:w-72">
            <Select
              aria-label="Date range"
              value={range}
              onChange={setRange}
              options={rangeOptions.map((option) => (
                option.value === range ? { ...option, label: rangeCaption(range, customStart, customEnd) } : option
              ))}
            />
          </div>
        </div>

        {range === 'custom' && (
          <div className="max-w-md lg:ml-auto">
            <DateRangePicker
              label="Custom date range"
              startDate={customStart}
              endDate={customEnd}
              onChange={({ startDate, endDate }) => {
                setCustomStart(startDate)
                setCustomEnd(endDate)
              }}
            />
          </div>
        )}
      </div>

      <section className="flex flex-col gap-4 rounded-[12px] border border-primary/40 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-primary-light text-[15px] font-semibold text-primary">
            {userInitials(focusActor)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-section-heading font-semibold text-body-text">{focusActor}</p>
              {directoryUser && <span className="text-label text-muted">{directoryUser.id}</span>}
              <StatusBadge status={directoryUser?.status || 'active'} label={directoryUser?.status === 'inactive' ? 'Inactive account' : 'Active account'} />
            </div>
            <p className="mt-1 text-label text-muted">
              Role: {focusRole}
              {directoryUser?.department ? ` · ${directoryUser.department}` : ''}
            </p>
            <p className="text-label text-muted">
              Last login: {directoryUser?.lastLogin || 'Not recorded'}
              <span className="px-1.5">·</span>
              IP {focusIp}
            </p>
          </div>
        </div>
        <button type="button" onClick={openProfile} className="inline-flex items-center gap-1 text-body font-semibold text-primary">
          View User Profile
          <ArrowRight aria-hidden="true" className="size-4" />
        </button>
      </section>

      <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <StatCard label="Total activities" value={filtered.length} hint="Events in the current view" icon={Shield} tone="text-primary bg-primary-light" />
        <StatCard label="Successful actions" value={successCount} hint={`${successRate}% of this view`} icon={Shield} tone="text-success bg-[#DCFCE7]" valueClass="text-success" />
        <StatCard label="Failed / security events" value={failedCount + warningCount} hint={`${failedCount} failed, ${warningCount} warnings`} icon={ShieldAlert} tone="text-danger bg-[#FEE2E2]" valueClass="text-danger" />
      </section>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-[12px] border border-divider bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 border-b border-divider pb-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="text-section-heading font-semibold text-body-text">Audit stream</h2>
            <div className="flex flex-wrap gap-1">
              {streamOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStream((current) => (current === option.value ? '' : option.value))}
                  className={`rounded-full px-3 py-1 text-label font-medium ${
                    stream === option.value ? 'bg-primary text-white' : 'text-muted hover:bg-table-header'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="mt-4 text-body text-muted">Loading audit history...</p>
          ) : error ? (
            <p className="mt-4 rounded-[10px] border border-danger/20 bg-danger-light px-3 py-2 text-label text-danger">{error}</p>
          ) : groups.length === 0 ? (
            <EmptyState
              className="mt-4"
              variant={filtersActive ? 'no-results' : 'no-data'}
              title={filtersActive ? 'No matching audit records' : 'No audit records'}
              description={filtersActive ? 'Try another user, role, module, stream, or date range.' : 'Business and data-change events will appear in this stream.'}
              action={filtersActive ? <Button variant="secondary" onClick={resetFilters}>Reset</Button> : null}
            />
          ) : (
            <div className="mt-4 flex flex-col gap-5">
              {groups.map((group) => (
                <div key={group.date}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[12px] font-semibold tracking-[0.08em] text-primary uppercase">
                      {formatAuditDate(group.date)}
                      <span className="ml-3 font-medium tracking-normal text-muted normal-case">{formatAuditFullDate(group.date)}</span>
                    </p>
                    <span className="text-label text-muted">{group.items.length} events logged</span>
                  </div>
                  <ul className="mt-3 flex flex-col gap-3">
                    {group.items.map((record) => {
                      const tone = statusStyle[record.status] || statusStyle[AUDIT_STATUSES.SUCCESS]
                      const Icon = eventIcon(record)
                      const active = selected?.id === record.id
                      return (
                        <li key={record.id}>
                          <article className={`rounded-[12px] border bg-app-background px-3 py-3 sm:px-4 ${active ? 'border-primary' : 'border-divider'}`}>
                            <div className="flex gap-3">
                              <span className={`mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full ${
                                record.status === AUDIT_STATUSES.FAILED ? 'bg-[#FEE2E2] text-danger' : record.status === AUDIT_STATUSES.WARNING ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#DCFCE7] text-success'
                              }`}
                              >
                                <Icon aria-hidden="true" className="size-4" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                  <div>
                                    <p className="text-label text-muted">{record.time}</p>
                                    <h3 className="text-body font-semibold text-body-text">{record.action}</h3>
                                  </div>
                                  <StatusBadge label={tone.label} variant={tone.variant} />
                                </div>
                                <p className="mt-1 text-label leading-5 text-muted">{record.description}</p>
                                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-label text-muted">
                                  <span>Module: {record.module}</span>
                                  <span>Resource ID: {record.resource}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedId(record.id)
                                      setPanelOpen(true)
                                    }}
                                    className="inline-flex items-center gap-1 font-semibold text-primary"
                                  >
                                    View details
                                    <ArrowRight aria-hidden="true" className="size-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </article>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
          {pagination.totalPages > 1 && (
            <div className="mt-4 border-t border-divider pt-4">
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.total}
                itemsPerPage={pagination.limit}
                onPageChange={setPage}
              />
            </div>
          )}
        </section>

        <aside className="rounded-[12px] border border-divider bg-white p-4 sm:p-5 xl:sticky xl:top-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-section-heading font-semibold text-body-text">Activity event details</h2>
            <button type="button" aria-label="Close details" onClick={() => setPanelOpen(false)} className="text-muted">
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
          {selected ? (
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2 rounded-[10px] bg-app-background px-3 py-2">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Activity ID</p>
                  <p className="text-body font-semibold text-body-text">#{selected.id}</p>
                </div>
                <StatusBadge label={statusStyle[selected.status]?.label} variant={statusStyle[selected.status]?.variant} />
              </div>
              <dl className="mt-3">
                <Detail label="Performed by" value={`${selected.actor}${selected.actorId ? ` (${selected.actorId})` : ''}`} />
                <Detail label="User role" value={selected.role} />
                <Detail label="Activity type" value={selected.action} />
                <Detail label="Affected module" value={selected.module} />
                <Detail label="Resource ID" value={selected.resource} />
                <Detail label="Timestamp" value={`${formatAuditFullDate(selected.date)} · ${selected.time}`} />
                <Detail label="IP & client" value={selected.ip} />
              </dl>
              <div className="mt-3 rounded-[10px] border border-divider bg-app-background p-3">
                <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Event narrative</p>
                <p className="mt-1 text-label leading-5 text-body-text">{selected.description}</p>
              </div>
              <Button
                className="mt-4 w-full"
                icon={<Eye />}
                onClick={() => setModuleName(selected.module)}
              >
                View related audit log
              </Button>
              <Button className="mt-2 w-full" variant="secondary" onClick={() => setPanelOpen(false)}>
                Close panel
              </Button>
              <p className="mt-3 text-[11px] leading-4 text-muted">
                Directory reference {selected.id}.
              </p>
            </div>
          ) : (
            <p className="mt-4 text-body text-muted">Select an event to open its details.</p>
          )}
        </aside>
      </div>
    </div>
  )
}

function CriteriaChip({ label, onClear }) {
  return (
    <button
      type="button"
      onClick={onClear}
      disabled={!onClear}
      className="inline-flex items-center gap-1 rounded-full border border-divider bg-white px-2 py-0.5 text-[11px] font-medium text-body-text disabled:cursor-default"
    >
      {label}
      {onClear && <X aria-hidden="true" className="size-3 text-muted" />}
    </button>
  )
}

function StatCard({ label, value, hint, icon: Icon, tone, valueClass = 'text-body-text' }) {
  return (
    <article className="rounded-[12px] border border-divider bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">{label}</p>
        <span className={`inline-flex size-8 items-center justify-center rounded-full ${tone}`}>
          <Icon aria-hidden="true" className="size-4" />
        </span>
      </div>
      <p className={`mt-2 text-[32px] leading-none font-semibold ${valueClass}`}>{value}</p>
      <p className="mt-3 text-label text-muted">{hint}</p>
    </article>
  )
}

function Detail({ label, value }) {
  return (
    <div className="grid grid-cols-[120px_minmax(0,1fr)] gap-3 border-b border-divider py-2.5 last:border-b-0">
      <dt className="text-label text-muted">{label}</dt>
      <dd className="text-right text-label font-medium text-body-text">{value || '—'}</dd>
    </div>
  )
}

export default AuditHistory
